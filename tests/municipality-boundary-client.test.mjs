import test from 'node:test';
import assert from 'node:assert/strict';
import { createMunicipalityBoundaryClient } from '../src/providers/municipalityBoundaryClient.ts';
import { BoundaryRateLimitError, parseMunicipalityBoundary, parseBoundaryRetryAfter } from '../src/providers/municipalityBoundary.ts';

const base = Date.UTC(2026, 11, 4, 12);
const raw = code => ({ type: 'Feature', properties: { kommunkod: code, kommunnamn: `Test ${code}`, lanskod: '03' },
  attribution: ['Syntetisk källa'], geometry: { type: 'Polygon', coordinates: [[[16, 58], [17, 58], [17, 59], [16, 58]]] } });
const data = code => parseMunicipalityBoundary(raw(code), code);
const signal = () => new AbortController().signal;
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

test('cache ger oberoende kopior med ursprunglig attribution och hämtningstid', async () => {
  let calls = 0, time = base;
  const client = createMunicipalityBoundaryClient(async code => { calls++; return data(code); }, () => time);
  const a = await client.get('0380', signal());
  a.data.geometry.coordinates[0][0][0] = 99; a.data.municipality.attribution.push('Ändrad');
  time += 10000;
  const b = await client.get('0380', signal());
  assert.equal(calls, 1);
  assert.deepEqual(b.data, data('0380'));
  assert.equal(b.retrievedAt, new Date(base).toISOString());
});

test('två samtidiga konsumenter delar ett nätverksanrop men får separata kopior', async () => {
  let calls = 0;
  const wait = deferred();
  const client = createMunicipalityBoundaryClient(async () => { calls++; return wait.promise; });
  const a = client.get('0380', signal()), b = client.get('0380', signal());
  assert.equal(calls, 1);
  wait.resolve(data('0380'));
  const [first, second] = await Promise.all([a, b]);
  assert.deepEqual(first, second);
  assert.notEqual(first.data.geometry, second.data.geometry);
});

test('en konsuments abort avbryter inte en annan konsument', async () => {
  const wait = deferred(), first = new AbortController();
  let networkSignal;
  const client = createMunicipalityBoundaryClient((_code, current) => { networkSignal = current; return wait.promise; });
  const a = client.get('0380', first.signal), b = client.get('0380', signal());
  first.abort();
  await assert.rejects(a, { name: 'AbortError' });
  assert.equal(networkSignal.aborted, false);
  wait.resolve(data('0380')); await b;
  assert.deepEqual((await client.get('0380', signal())).data, data('0380'));
});

test('alla konsumenters abort tar bort pågående anrop; sent svar får inte fylla eller skriva över cache', async () => {
  const old = deferred(), current = deferred(), first = new AbortController(), second = new AbortController();
  let calls = 0, networkSignal;
  const client = createMunicipalityBoundaryClient((_code, currentSignal) => {
    calls++; if (calls === 1) networkSignal = currentSignal;
    return calls === 1 ? old.promise : current.promise;
  });
  const a = client.get('0380', first.signal), b = client.get('0380', second.signal);
  first.abort(); second.abort();
  await Promise.all([assert.rejects(a, { name: 'AbortError' }), assert.rejects(b, { name: 'AbortError' })]);
  assert.equal(networkSignal.aborted, true);
  const next = client.get('0380', signal()); assert.equal(calls, 2);
  const fresh = data('0380'); fresh.municipality.kommunnamn = 'Senast';
  current.resolve(fresh); await next;
  old.resolve(data('0380')); await new Promise(resolve => setImmediate(resolve));
  assert.equal((await client.get('0380', signal())).data.municipality.kommunnamn, 'Senast');
  assert.equal(calls, 2);
});

test('redan avbruten signal gör inget anrop och kan inte läsa eller förstöra cache', async () => {
  let calls = 0;
  const client = createMunicipalityBoundaryClient(async code => { calls++; return data(code); });
  const stopped = new AbortController(); stopped.abort();
  await assert.rejects(client.get('0380', stopped.signal), { name: 'AbortError' });
  assert.equal(calls, 0);
  await client.get('0380', signal());
  await assert.rejects(client.get('0380', stopped.signal), { name: 'AbortError' });
  await client.get('0380', signal()); assert.equal(calls, 1);
});

for (const failure of ['nätverk', 'fel kod', 'saknad attribution', 'ogiltig geometri']) {
  test(`${failure} cachas inte; senare manuellt anrop kan lyckas`, async () => {
    let calls = 0;
    const client = createMunicipalityBoundaryClient(async code => {
      if (++calls === 1) {
        if (failure === 'nätverk') throw new Error('Nätverksfel');
        const invalid = data(failure === 'fel kod' ? '0180' : code);
        if (failure === 'saknad attribution') delete invalid.municipality.attribution;
        if (failure === 'ogiltig geometri') invalid.geometry.coordinates = [];
        return invalid;
      }
      return data(code);
    });
    await assert.rejects(client.get('0380', signal()));
    await client.get('0380', signal()); await client.get('0380', signal());
    assert.equal(calls, 2);
  });
}

test('olika kommunkoder har oberoende pågående hämtningar och cache', async () => {
  const a = deferred(), b = deferred(), calls = [];
  const client = createMunicipalityBoundaryClient(code => { calls.push(code); return code === '0380' ? a.promise : b.promise; });
  const pa = client.get('0380', signal()), pb = client.get('0180', signal());
  b.resolve(data('0180')); assert.equal((await pb).data.municipality.kommunkod, '0180');
  a.resolve(data('0380')); assert.equal((await pa).data.municipality.kommunkod, '0380');
  await client.get('0380', signal()); await client.get('0180', signal());
  assert.deepEqual(calls, ['0380', '0180']);
});

test('429 spärrar bara nya gränshämtningar till Retry-After; cache fungerar och ingen timer hämtar automatiskt', async () => {
  let time = base;
  const calls = [];
  const client = createMunicipalityBoundaryClient(async code => {
    calls.push(code);
    if (code === '0180') throw new BoundaryRateLimitError(base + 2000);
    return data(code);
  }, () => time);
  await client.get('0380', signal());
  await assert.rejects(client.get('0180', signal()), { retryAt: base + 2000 });
  await client.get('0380', signal());
  await assert.rejects(client.get('1280', signal()), { retryAt: base + 2000 });
  time += 1999;
  await assert.rejects(client.get('1280', signal()), BoundaryRateLimitError);
  assert.deepEqual(calls, ['0380', '0180']);
  time++;
  assert.deepEqual(calls, ['0380', '0180']);
  await client.get('1280', signal());
  assert.deepEqual(calls, ['0380', '0180', '1280']);
});

test('429 utan tillgänglig/giltig Retry-After hittar inte på väntetid eller automatisk retry', async () => {
  let calls = 0;
  const client = createMunicipalityBoundaryClient(async code => {
    if (++calls === 1) throw new BoundaryRateLimitError(null);
    return data(code);
  });
  await assert.rejects(client.get('0380', signal()), { retryAt: null });
  assert.equal(calls, 1);
  await client.get('0380', signal()); assert.equal(calls, 2);
});

test('sent 429 från helt avbrutet anrop inför ingen ny spärr', async () => {
  const wait = deferred(), abort = new AbortController();
  let calls = 0;
  const client = createMunicipalityBoundaryClient(async code => ++calls === 1 ? wait.promise : data(code), () => base);
  const stopped = client.get('0380', abort.signal); abort.abort();
  await assert.rejects(stopped, { name: 'AbortError' });
  wait.reject(new BoundaryRateLimitError(base + 60000)); await new Promise(resolve => setImmediate(resolve));
  await client.get('0180', signal()); assert.equal(calls, 2);
});

for (const [label, value, expected] of [
  ['sekunder', '60', base + 60000], ['noll', '0', base], ['blanksteg', ' 12 ', base + 12000],
  ['HTTP-datum', new Date(base + 10000).toUTCString(), base + 10000],
  ['äldre RFC850-datum', 'Friday, 04-Dec-26 12:00:10 GMT', base + 10000],
  ['äldre asctime-datum', 'Fri Dec  4 12:00:10 2026', base + 10000],
  ['förflutet datum', new Date(base - 10000).toUTCString(), base],
  ['saknat', null, null], ['tomt', '', null], ['negativt', '-1', null], ['decimalt', '1.5', null],
  ['text', 'senare', null], ['ISO-datum', '2026-12-04T12:00:10Z', null],
  ['ogiltig dag', 'Fri, 31 Feb 2026 12:00:10 GMT', null], ['för stort', '9999999999999999999999', null],
]) test(`Retry-After tolkar ${label}`, () => assert.equal(parseBoundaryRetryAfter(value, base), expected));
