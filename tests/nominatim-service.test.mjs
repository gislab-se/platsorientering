import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNominatimService, NominatimServiceError } from '../server/nominatimService.ts';

const body = JSON.parse(readFileSync(new URL('./fixtures/nominatim-fridhem-vallentuna.observed.json', import.meta.url), 'utf8'));
const response = () => ({ status: 200, retryAfter: null, body: structuredClone(body) });
const deferred = () => {
  let resolve;
  const promise = new Promise(yes => { resolve = yes; });
  return { promise, resolve };
};
const flush = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
const signal = () => new AbortController().signal;

// ENDAST simulering, ingen driftadapter. Delas explicit av alla testinstanser.
// Lås/kö/policy/cache modellerar ett atomiskt gemensamt hostinglager.
class SimulatedStore {
  policy = { nextStartAt: 0, blockedUntil: 0, rateLimitVersion: 0 };
  cache = new Map();
  queue = [];
  active = false;
  async readPolicy() { return structuredClone(this.policy); }
  async writePolicy(value) { this.policy = structuredClone(value); }
  async readCache(key) { return structuredClone(this.cache.get(key) ?? null); }
  async writeCache(key, value, maxEntries) {
    this.cache.delete(key);
    this.cache.set(key, structuredClone(value));
    while (this.cache.size > maxEntries) this.cache.delete(this.cache.keys().next().value);
  }
  withLock(work, abortSignal, maxQueued) {
    return new Promise((resolve, reject) => {
      if (abortSignal.aborted) { reject(new DOMException('Avbruten', 'AbortError')); return; }
      if (this.active && this.queue.length >= maxQueued) {
        reject(new NominatimServiceError('busy', 'Söktjänsten är upptagen. Försök igen senare.'));
        return;
      }
      const job = { work, resolve, reject, abortSignal, cancel: null };
      job.cancel = () => {
        const index = this.queue.indexOf(job);
        if (index < 0) return;
        this.queue.splice(index, 1);
        abortSignal.removeEventListener('abort', job.cancel);
        reject(new DOMException('Avbruten', 'AbortError'));
      };
      this.queue.push(job);
      abortSignal.addEventListener('abort', job.cancel, { once: true });
      this.drain();
    });
  }
  drain() {
    if (this.active || !this.queue.length) return;
    this.active = true;
    const job = this.queue.shift();
    job.abortSignal.removeEventListener('abort', job.cancel);
    Promise.resolve().then(job.work).then(job.resolve, job.reject).finally(() => {
      this.active = false;
      this.drain();
    });
  }
}

function setup() {
  let time = Date.parse('2026-12-08T10:00:00Z');
  const store = new SimulatedStore();
  const starts = [];
  const clock = {
    now: () => time,
    wait: async (ms, s) => {
      if (s.aborted) throw new DOMException('Avbruten', 'AbortError');
      time += ms;
    },
  };
  const transport = { search: async (query, s) => { starts.push({ query, time, signal: s }); return response(); } };
  const create = (options = {}) => createNominatimService({ store, clock, transport, ...options });
  return { store, starts, clock, transport, create,
    advance(ms) { time += ms; },
    search(service, query = 'Fridhem, Vallentuna', s = signal()) { return service.search({ query }, s); },
  };
}

test('Centraltjänst: samma normaliserade fråga cachas med kopierade data och attribution', async () => {
  const h = setup(), service = h.create();
  const first = await h.search(service, ' Fridhem,  Vallentuna ');
  first.places[0].position.coordinates[0] = 0;
  const second = await h.search(service, 'fridhem, vallentuna');
  assert.equal(h.starts.length, 1);
  assert.equal(second.places.length, 4);
  assert.equal(second.places[0].position.coordinates[0], 18.0296642);
  assert.match(second.attribution[0], /OpenStreetMap contributors/);
});

test('Centraltjänst: två användare delar anrop, en avbrytning påverkar inte den andra', async () => {
  const h = setup(), gate = deferred(), controller = new AbortController();
  h.transport.search = async (q, s) => { h.starts.push({ signal: s }); return gate.promise; };
  const service = h.create();
  const first = h.search(service, 'Fridhem', controller.signal);
  const firstRejected = assert.rejects(first, { name: 'AbortError' });
  const second = h.search(service, 'Fridhem');
  await flush();
  controller.abort();
  await firstRejected;
  assert.equal(h.starts[0].signal.aborted, false);
  gate.resolve(response());
  assert.equal((await second).places.length, 4);
  assert.equal(h.starts.length, 1);
});

test('Centraltjänst: globalt intervall och ingen parallellitet med två tjänsteinstanser', async () => {
  const h = setup();
  let active = 0, maximum = 0;
  h.transport.search = async query => {
    active++;
    maximum = Math.max(maximum, active);
    h.starts.push({ query, time: h.clock.now() });
    await Promise.resolve();
    active--;
    return response();
  };
  const a = h.create(), b = h.create();
  await Promise.all(Array.from({ length: 12 }, (_, i) => h.search(i % 2 ? a : b, `Manuell testfråga ${i}`)));
  assert.equal(h.starts.length, 12);
  assert.equal(maximum, 1);
  for (let i = 1; i < h.starts.length; i++) assert.ok(h.starts[i].time - h.starts[i - 1].time >= 1100);
});

test('Centraltjänst: två instanser återkontrollerar gemensam cache för identiska frågor', async () => {
  const h = setup();
  await Promise.all([h.search(h.create()), h.search(h.create())]);
  assert.equal(h.starts.length, 1);
});

test('Centraltjänst: ny instans återanvänder cache och sparat intervall efter omstart', async () => {
  const h = setup();
  await h.search(h.create(), 'A');
  const afterRestart = h.create();
  await h.search(afterRestart, 'A');
  await h.search(afterRestart, 'B');
  assert.equal(h.starts.length, 2);
  assert.ok(h.starts[1].time - h.starts[0].time >= 1100);
});

test('Centraltjänst: sparad kraschreservation väntas ut av ny instans', async () => {
  const h = setup();
  h.store.policy.nextStartAt = h.clock.now() + 11_100;
  const reservedUntil = h.store.policy.nextStartAt;
  await h.search(h.create());
  assert.equal(h.starts[0].time, reservedUntil);
});

test('Centraltjänst: lyckad cache gäller 24 timmar utan automatisk uppdatering', async () => {
  const h = setup(), service = h.create();
  await h.search(service);
  h.advance(86_400_000 - 1);
  await h.search(service);
  assert.equal(h.starts.length, 1);
  h.advance(2);
  assert.equal(h.starts.length, 1);
  await h.search(service);
  assert.equal(h.starts.length, 2);
});

test('Centraltjänst: tomt svar cachas fem minuter med okänd fullständighet', async () => {
  const h = setup();
  h.transport.search = async () => { h.starts.push({}); return { ...response(), body: { ...body, features: [] } }; };
  const service = h.create();
  assert.equal((await h.search(service)).completeness.status, 'unknown');
  h.advance(299_999);
  await h.search(service);
  assert.equal(h.starts.length, 1);
  h.advance(2);
  await h.search(service);
  assert.equal(h.starts.length, 2);
});

test('Centraltjänst: 429 stoppar gamla köjobb, respekterar Retry-After och tillåter cache', async () => {
  const h = setup(), service = h.create(), gate = deferred();
  await h.search(service, 'Cachad');
  h.transport.search = async () => { h.starts.push({ time: h.clock.now() }); return gate.promise; };
  const limited = h.search(service, 'Begränsad');
  const queued = h.search(h.create(), 'Äldre köjobb');
  const outcomes = Promise.allSettled([limited, queued]);
  await flush();
  gate.resolve({ status: 429, retryAfter: '10' });
  const results = await outcomes;
  assert.ok(results.every(v => v.status === 'rejected' && v.reason.kind === 'rate-limit'));
  const blockedUntil = h.store.policy.blockedUntil;
  assert.equal(blockedUntil, h.clock.now() + 10_000);
  await h.search(service, 'Cachad');
  await assert.rejects(h.search(h.create(), 'Ny manuell fråga'), e => e.kind === 'rate-limit' && e.retryAt === blockedUntil);
  assert.equal(h.starts.length, 2);
  h.advance(10_001);
  await flush();
  assert.equal(h.starts.length, 2);
  h.transport.search = async () => { h.starts.push({}); return response(); };
  await h.search(h.create(), 'Ny manuell fråga');
  assert.equal(h.starts.length, 3);
});

test('Centraltjänst: Retry-After som HTTP-datum bevaras i gemensamt lager', async () => {
  const h = setup(), until = h.clock.now() + 20_000;
  h.transport.search = async () => ({ status: 429, retryAfter: new Date(until).toUTCString() });
  await assert.rejects(h.search(h.create()), e => e.kind === 'rate-limit' && e.retryAt === until);
  await assert.rejects(h.search(h.create(), 'B'), e => e.kind === 'rate-limit' && e.retryAt === until);
  assert.equal(h.store.policy.blockedUntil, until);
});

for (const value of [null, 'ogiltigt', '-1', '1.5', 'Tue, 99 Dec 2026 10:00:00 GMT']) {
  test(`Centraltjänst: ogiltigt/saknat Retry-After (${value}) ger ingen påhittad tid`, async () => {
    const h = setup();
    h.transport.search = async () => ({ status: 429, retryAfter: value });
    await assert.rejects(h.search(h.create()), e => e.kind === 'rate-limit' && e.retryAt === null);
    assert.equal(h.store.policy.blockedUntil, 0);
    assert.equal(h.store.policy.rateLimitVersion, 1);
  });
}

test('Centraltjänst: 429 utan Retry-After återstartar inte automatiskt gamla köjobb', async () => {
  const h = setup(), gate = deferred();
  h.transport.search = async () => { h.starts.push({}); return gate.promise; };
  const a = h.search(h.create(), 'A'), b = h.search(h.create(), 'B');
  const all = Promise.allSettled([a, b]);
  await flush();
  gate.resolve({ status: 429, retryAfter: null });
  assert.ok((await all).every(v => v.status === 'rejected' && v.reason.kind === 'rate-limit'));
  assert.equal(h.starts.length, 1);
});

test('Centraltjänst: HTTP-fel cachas inte och ger inget automatiskt återförsök', async () => {
  const h = setup(), service = h.create();
  h.transport.search = async () => { h.starts.push({}); return { status: 500, retryAfter: null }; };
  await assert.rejects(h.search(service), e => e.kind === 'upstream');
  assert.equal(h.store.cache.size, 0);
  h.transport.search = async () => { h.starts.push({}); return response(); };
  await h.search(service);
  assert.equal(h.starts.length, 2);
});

test('Centraltjänst: ogiltig geometri cachas inte', async () => {
  const h = setup(), invalid = response();
  invalid.body.features[0].geometry.coordinates = [999, 999];
  h.transport.search = async () => invalid;
  await assert.rejects(h.search(h.create()), { name: 'ValidationError' });
  assert.equal(h.store.cache.size, 0);
});

test('Centraltjänst: sista avbrytningen stoppar transport, sena svar fyller inte cache', async () => {
  const h = setup(), gate = deferred(), controller = new AbortController();
  h.transport.search = async (q, s) => { h.starts.push({ signal: s }); return gate.promise; };
  const service = h.create();
  const request = h.search(service, 'A', controller.signal);
  const rejected = assert.rejects(request, { name: 'AbortError' });
  await flush();
  controller.abort();
  await rejected;
  assert.equal(h.starts[0].signal.aborted, true);
  gate.resolve(response());
  await flush();
  assert.equal(h.store.cache.size, 0);
  h.transport.search = async () => { h.starts.push({}); return response(); };
  await h.search(service, 'A');
  assert.equal(h.starts.length, 2);
});

test('Centraltjänst: avbokat köjobb skickas aldrig och påverkar inte aktiv beställare', async () => {
  const h = setup(), gate = deferred(), controller = new AbortController();
  h.transport.search = async (q, s) => { h.starts.push({ query: q, signal: s }); return gate.promise; };
  const service = h.create(), active = h.search(service, 'A');
  const queued = h.search(service, 'B', controller.signal);
  const rejected = assert.rejects(queued, { name: 'AbortError' });
  await flush();
  controller.abort();
  await rejected;
  assert.equal(h.starts[0].signal.aborted, false);
  gate.resolve(response());
  await active;
  await flush();
  assert.equal(h.starts.length, 1);
});

test('Centraltjänst: kögränsen gäller även mellan två instanser', async () => {
  const h = setup(), gate = deferred();
  h.transport.search = async () => gate.promise;
  const a = h.create(), b = h.create();
  const controllers = Array.from({ length: 22 }, () => new AbortController());
  const requests = controllers.map((c, i) => h.search(i % 2 ? a : b, `Q${i}`, c.signal));
  const all = Promise.allSettled(requests);
  await flush();
  assert.equal(h.store.queue.length, 20);
  controllers.forEach(c => c.abort());
  gate.resolve(response());
  const results = await all;
  assert.equal(results.filter(r => r.status === 'rejected' && r.reason.kind === 'busy').length, 1);
  assert.equal(h.store.queue.length, 0);
});

test('Centraltjänst: timeout ger fel utan cache eller automatisk retry', async () => {
  const h = setup();
  h.transport.search = async () => { h.starts.push({}); return new Promise(() => {}); };
  await assert.rejects(h.search(h.create({ requestTimeoutMs: 5 })), e => e.kind === 'timeout');
  assert.equal(h.starts.length, 1);
  assert.equal(h.store.cache.size, 0);
});

test('Centraltjänst: saknad transport eller gemensamt lager kan inte starta tjänsten', () => {
  const h = setup();
  assert.throws(() => h.create({ store: undefined }), e => e.kind === 'coordination');
  assert.throws(() => h.create({ transport: undefined }), e => e.kind === 'coordination');
});

for (const method of ['readCache', 'readPolicy', 'writePolicy']) {
  test(`Centraltjänst: lagringsfel i ${method} stoppar alla upstream-anrop`, async () => {
    const h = setup();
    h.store[method] = async () => { throw new Error('Simulerat lagringsfel'); };
    await assert.rejects(h.search(h.create()));
    assert.equal(h.starts.length, 0);
  });
}

test('Centraltjänst: korrupt koordinationspolicy stoppar transport', async () => {
  const h = setup();
  h.store.policy.blockedUntil = NaN;
  await assert.rejects(h.search(h.create()), e => e.kind === 'coordination');
  assert.equal(h.starts.length, 0);
});

test('Centraltjänst: tom/lång fråga och redan avbrutet arbete når aldrig transport', async () => {
  const h = setup(), service = h.create(), controller = new AbortController();
  await assert.rejects(h.search(service, ' '), e => e.kind === 'invalid-query');
  await assert.rejects(h.search(service, 'a'.repeat(201)), e => e.kind === 'invalid-query');
  controller.abort();
  await assert.rejects(h.search(service, 'A', controller.signal), { name: 'AbortError' });
  assert.equal(h.starts.length, 0);
});

test('Centraltjänst: gammalt avbrutet arbete raderar inte ett nytt delat arbete för samma fråga', async () => {
  const h = setup(), old = deferred(), fresh = deferred(), controller = new AbortController();
  h.transport.search = async () => {
    h.starts.push({});
    return h.starts.length === 1 ? old.promise : fresh.promise;
  };
  const service = h.create();
  const first = h.search(service, 'A', controller.signal);
  const rejected = assert.rejects(first, { name: 'AbortError' });
  await flush();
  controller.abort();
  const second = h.search(service, 'A');
  await rejected;
  await flush();
  old.resolve(response());
  await flush();
  const third = h.search(service, 'A');
  await flush();
  assert.equal(h.starts.length, 2);
  assert.equal(h.store.cache.size, 0);
  fresh.resolve(response());
  await Promise.all([second, third]);
  assert.equal(h.store.cache.size, 1);
});

test('Centraltjänst: för gammal cache kringgår inte en aktiv global 429-spärr', async () => {
  const h = setup(), service = h.create();
  await h.search(service);
  h.advance(86_400_001);
  h.store.policy.blockedUntil = h.clock.now() + 10_000;
  await assert.rejects(h.search(service), e => e.kind === 'rate-limit');
  assert.equal(h.starts.length, 1);
});

test('Centraltjänst: cachelagret får en gräns på 500 poster', async () => {
  const h = setup(), service = h.create();
  await h.search(service, 'A');
  const entry = [...h.store.cache.values()][0];
  for (let i = 0; i < 499; i++) h.store.cache.set(`syntetisk-${i}`, structuredClone(entry));
  await h.search(service, 'B');
  assert.equal(h.store.cache.size, 500);
  assert.equal(h.store.cache.has('nominatim-geojson-se-sv-10-settlements-v1:a'), false);
});

test('Centraltjänst: misslyckad cacheskrivning behåller global paus och gör ingen retry', async () => {
  const h = setup();
  h.store.writeCache = async () => { throw new Error('Simulerat lagringsfel'); };
  await assert.rejects(h.search(h.create()));
  assert.equal(h.starts.length, 1);
  assert.ok(h.store.policy.nextStartAt >= h.clock.now() + 1100);
});

test('Centraltjänst: långsam reservationsskrivning ger inget oskyddat transportanrop', async () => {
  const h = setup();
  const write = h.store.writePolicy.bind(h.store);
  h.store.writePolicy = async policy => { await write(policy); h.advance(10_001); };
  await assert.rejects(h.search(h.create()), e => e.kind === 'coordination');
  assert.equal(h.starts.length, 0);
});
