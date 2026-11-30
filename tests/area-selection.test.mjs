import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { parseMunicipalityBoundary } from '../src/providers/municipalityBoundary.ts';
import { parseAreaOfInterest } from '../src/domain/validation.ts';

// Syntetiska svar; inga liveanrop eller återpublicerade kart-api-geometrier.
const boundary = (code, name = `Test ${code}`) => parseMunicipalityBoundary({
  type: 'Feature', properties: { kommunkod: code, kommunnamn: name, lanskod: '03' },
  attribution: ['Syntetisk polygonkälla'],
  geometry: { type: 'Polygon', coordinates: [[[17, 59], [18, 59], [18, 60], [17, 59]]] },
}, code);
const readyLookup = code => ({ status: 'ready', data: {
  ...boundary(code).municipality, attribution: ['Syntetisk uppslagskälla'],
}, completeness: { status: 'complete', scope: 'syntetiskt prov' } });
const emptyLookup = () => ({ status: 'empty', reason: 'Ingen träff', sources: [],
  completeness: { status: 'unknown', scope: 'syntetiskt prov', reason: 'test' } });
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const create = (overrides = {}) => createAreaSelection({
  lookup: async () => readyLookup('0380'),
  boundary: async code => boundary(code), ...overrides,
});

test('gemensamt kommunval bevarar 0380, validerad geometri, källa och okänd årgång', async () => {
  const store = create();
  const states = [];
  store.subscribe(state => states.push(state));
  await store.selectMunicipality('0380');
  assert.deepEqual(states.map(s => s.status), ['idle', 'loading', 'ready']);
  const { area } = store.getState();
  assert.equal(area.selection.municipalityCode, '0380');
  assert.equal(area.id, 'municipality:0380');
  assert.equal(area.geometryVintage.status, 'unknown');
  assert.equal(area.geometrySource.referenceTime.status, 'unknown');
  assert.equal(area.geometrySource.sourceUrl, 'https://api.kart-api.se/v1/kommun/0380');
  assert.deepEqual(parseAreaOfInterest(area, area.geometrySource.sourceCrs), area);
});

test('kodval och kartklick uppdaterar samma valkanal och bevarar attribution', async () => {
  const store = create({ lookup: async point => {
    assert.deepEqual(point, { lat: 59, lon: 18 });
    return readyLookup('0180');
  } });
  await store.selectMunicipality('0380');
  await store.selectMunicipality({ lat: 59, lon: 18 });
  const { area } = store.getState();
  assert.equal(area.selection.municipalityCode, '0180');
  assert.deepEqual(area.geometrySource.attribution.value,
    ['Syntetisk uppslagskälla', 'Syntetisk polygonkälla']);
});

test('nytt val tar omedelbart bort föregående område medan svaret väntar', async () => {
  const wait = deferred();
  const store = create({ boundary: code => code === '0380' ? Promise.resolve(boundary(code)) : wait.promise });
  await store.selectMunicipality('0380');
  const next = store.selectMunicipality('0180');
  assert.deepEqual(store.getState(), { status: 'loading' });
  wait.resolve(boundary('0180'));
  await next;
  assert.equal(store.getState().area.selection.municipalityCode, '0180');
});

test('tomt kartuppslag tömmer tidigare område och hämtar ingen ny polygon', async () => {
  const calls = [];
  const store = create({ lookup: async () => emptyLookup(), boundary: async code => {
    calls.push(code); return boundary(code);
  } });
  await store.selectMunicipality('0380');
  await store.selectMunicipality({ lat: 0, lon: 0 });
  assert.equal(store.getState().status, 'empty');
  assert.equal('area' in store.getState(), false);
  assert.deepEqual(calls, ['0380']);
});

test('polygonfel tömmer tidigare område och visar felet', async () => {
  const store = create({ boundary: async code => {
    if (code === '0180') throw new Error('Syntetiskt nätverksfel');
    return boundary(code);
  } });
  await store.selectMunicipality('0380');
  await store.selectMunicipality('0180');
  assert.deepEqual(store.getState(), { status: 'error', message: 'Syntetiskt nätverksfel' });
});

test('uppslagsfel lämnar inget valt område', async () => {
  const store = create({ lookup: async () => ({ status: 'error', error: {
    kind: 'network', message: 'Uppslag misslyckades', httpStatus: null,
  } }) });
  await store.selectMunicipality('0380');
  await store.selectMunicipality({ lat: 59, lon: 18 });
  assert.deepEqual(store.getState(), { status: 'error', message: 'Uppslag misslyckades' });
});

test('nytt val avbryter föregående signal; sent polygonsvar kan inte ersätta senaste valet', async () => {
  const wait = deferred();
  let firstSignal;
  const store = create({ boundary: async (code, signal) => {
    if (code === '0380') { firstSignal = signal; return wait.promise; }
    return boundary(code);
  } });
  const old = store.selectMunicipality('0380');
  await store.selectMunicipality('0180');
  assert.equal(firstSignal.aborted, true);
  const latest = store.getState();
  wait.resolve(boundary('0380')); // Simulerar en leverantör som ignorerar abort.
  await old;
  assert.equal(store.getState(), latest);
});

test('sent polygonfel kan inte ersätta ett nyare val eller dess laddningsstatus', async () => {
  const oldResponse = deferred(), newResponse = deferred();
  const store = create({ boundary: code => code === '0380' ? oldResponse.promise : newResponse.promise });
  const old = store.selectMunicipality('0380');
  const current = store.selectMunicipality('0180');
  oldResponse.reject(new Error('Sent fel'));
  await old;
  assert.deepEqual(store.getState(), { status: 'loading' });
  newResponse.resolve(boundary('0180'));
  await current;
  assert.equal(store.getState().area.selection.municipalityCode, '0180');
});

for (const [name, response] of [
  ['träff', () => readyLookup('0180')],
  ['tomt', emptyLookup],
  ['fel', () => ({ status: 'error', error: { message: 'Sent fel' } })],
]) {
  test(`sent kartuppslag (${name}) får inte starta en gammal polygonhämtning eller ändra valet`, async () => {
    const wait = deferred();
    const calls = [];
    const store = create({ lookup: () => wait.promise, boundary: async code => {
      calls.push(code); return boundary(code);
    } });
    const old = store.selectMunicipality({ lat: 59, lon: 18 });
    await store.selectMunicipality('0380');
    const latest = store.getState();
    wait.resolve(response());
    await old;
    assert.equal(store.getState(), latest);
    assert.deepEqual(calls, ['0380']);
  });
}

test('avslutad prenumeration får inga fler uppdateringar', async () => {
  const store = create();
  const states = [];
  const unsubscribe = store.subscribe(state => states.push(state.status));
  unsubscribe();
  await store.selectMunicipality('0380');
  assert.deepEqual(states, ['idle']);
});

const drawnCrs = { status: 'known', identifier: 'EPSG:4326', axisOrder: 'longitude-latitude' };
const drawnPolygon = () => ({ type: 'Polygon', coordinates: [
  [[16, 58], [17, 58], [17, 59], [16, 59], [16, 58]],
] });

test('ritat område lagras utan API-anrop, kommunkod eller påhittad extern källa', () => {
  const store = create({
    lookup: () => assert.fail('Ritat område får inte göra kommunuppslag'),
    boundary: () => assert.fail('Ritat område får inte hämta kommungräns'),
  });
  const input = drawnPolygon();
  const original = structuredClone(input);
  assert.deepEqual(store.selectDrawnArea(input, drawnCrs), { ok: true });
  const { area } = store.getState();
  assert.deepEqual(area.selection, { kind: 'drawn' });
  assert.equal(area.geometrySource, null);
  assert.equal(area.geometryVintage.status, 'unknown');
  assert.deepEqual(parseAreaOfInterest(area, drawnCrs), area);
  assert.deepEqual(input, original);
  input.coordinates[0][0][0] = 99;
  assert.deepEqual(area.geometry, original, 'Indata får inte kunna ändra den lagrade geometrin i efterhand');
});

test('redigering ersätter hela det aktiva området och bevarar hål och separata delar', () => {
  const store = create();
  store.selectDrawnArea(drawnPolygon(), drawnCrs);
  const previous = store.getState().area;
  const withHole = drawnPolygon();
  withHole.coordinates.push([[16.2, 58.2], [16.2, 58.4], [16.4, 58.4], [16.4, 58.2], [16.2, 58.2]]);
  const replacement = { type: 'MultiPolygon', coordinates: [withHole.coordinates,
    [[[18, 58], [19, 58], [19, 59], [18, 58]]]] };
  assert.deepEqual(store.selectDrawnArea(replacement, drawnCrs), { ok: true });
  assert.deepEqual(store.getState().area.geometry, replacement);
  assert.equal(store.getState().area.id, previous.id, 'Samma aktiva område uppdateras');
  assert.deepEqual(previous.geometry, drawnPolygon(), 'Föregående geometri muteras inte');
});

test('kommun och ritat område ersätter varandra; radering återställer inte gammal kommun', async () => {
  const store = create();
  const states = [];
  store.subscribe(state => states.push(state.status));
  await store.selectMunicipality('0380');
  store.selectDrawnArea(drawnPolygon(), drawnCrs);
  assert.deepEqual(store.getState().area.selection, { kind: 'drawn' });
  store.clear();
  assert.deepEqual(store.getState(), { status: 'idle' });
  await store.selectMunicipality('0180');
  assert.equal(store.getState().area.selection.municipalityCode, '0180');
  assert.deepEqual(states, ['idle', 'loading', 'ready', 'ready', 'idle', 'loading', 'ready']);
});

test('ogiltig geometri eller CRS ger begripligt fel utan att ändra bekräftat val', async () => {
  const store = create();
  const invalid = [
    [{ type: 'Polygon', coordinates: [] }, drawnCrs],
    [{ type: 'Polygon', coordinates: [[[16, 58], [17, 58], [17, 59], [16, 59]]] }, drawnCrs],
    [{ type: 'Polygon', coordinates: [[[16, 58], [16, 58], [16, 58], [16, 58]]] }, drawnCrs],
    [{ type: 'Polygon', coordinates: [[[500000, 6500000], [501000, 6500000], [501000, 6501000], [500000, 6500000]]] }, drawnCrs],
    [drawnPolygon(), { status: 'unknown', reason: 'Obekräftat CRS' }],
    [drawnPolygon(), { ...drawnCrs, identifier: 'EPSG:3006' }],
    [drawnPolygon(), { ...drawnCrs, axisOrder: 'latitude-longitude' }],
  ];
  await store.selectMunicipality('0380');
  for (const initial of ['municipality', 'drawn']) {
    if (initial === 'drawn') store.selectDrawnArea(drawnPolygon(), drawnCrs);
    const previous = store.getState();
    const notifications = [];
    const unsubscribe = store.subscribe(state => notifications.push(state));
    for (const [geometry, crs] of invalid) {
      const result = store.selectDrawnArea(geometry, crs);
      assert.equal(result.ok, false);
      assert.match(result.message, /Det ritade området kunde inte väljas:/);
      assert.equal(store.getState(), previous);
    }
    assert.deepEqual(notifications, [previous]);
    unsubscribe();
  }
});

test('avvisad ritning avbryter inte ett pågående giltigt kommunval', async () => {
  const wait = deferred();
  let signal;
  const store = create({ boundary: (_code, currentSignal) => { signal = currentSignal; return wait.promise; } });
  const pending = store.selectMunicipality('0380');
  assert.equal(store.selectDrawnArea(null, drawnCrs).ok, false);
  assert.equal(signal.aborted, false);
  assert.deepEqual(store.getState(), { status: 'loading' });
  wait.resolve(boundary('0380'));
  await pending;
  assert.equal(store.getState().area.selection.municipalityCode, '0380');
});

for (const action of ['draw', 'clear']) {
  for (const outcome of ['resolve', 'reject']) {
    test(`${action} avbryter kommungränsanrop och ignorerar sent ${outcome}`, async () => {
      const wait = deferred();
      let signal;
      const store = create({ boundary: (_code, currentSignal) => { signal = currentSignal; return wait.promise; } });
      const pending = store.selectMunicipality('0380');
      if (action === 'draw') store.selectDrawnArea(drawnPolygon(), drawnCrs);
      else {
        store.selectDrawnArea(drawnPolygon(), drawnCrs);
        store.clear();
      }
      assert.equal(signal.aborted, true);
      const expected = store.getState();
      if (outcome === 'resolve') wait.resolve(boundary('0380'));
      else wait.reject(new Error('Sent kommungränsfel'));
      await pending;
      assert.equal(store.getState(), expected);
    });
  }
}

for (const outcome of ['ready', 'empty', 'error', 'reject']) {
  test(`ritat område stoppar sent kommunuppslag (${outcome}) före gränshämtning`, async () => {
    const wait = deferred();
    const store = create({
      lookup: () => wait.promise,
      boundary: () => assert.fail('Gammalt uppslag får inte starta gränshämtning'),
    });
    const pending = store.selectMunicipality({ lat: 59, lon: 18 });
    store.selectDrawnArea(drawnPolygon(), drawnCrs);
    const expected = store.getState();
    if (outcome === 'reject') wait.reject(new Error('Sent uppslagsfel'));
    else wait.resolve(outcome === 'ready' ? readyLookup('0380') : outcome === 'empty'
      ? emptyLookup() : { status: 'error', error: { message: 'Sent uppslagsfel' } });
    await pending;
    assert.equal(store.getState(), expected);
  });
}

test('clear avbryter även ett direkt pågående kommunval utan tidigare ritning', async () => {
  const wait = deferred();
  let signal;
  const store = create({ boundary: (_code, currentSignal) => { signal = currentSignal; return wait.promise; } });
  const pending = store.selectMunicipality('0380');
  store.clear();
  assert.equal(signal.aborted, true);
  wait.resolve(boundary('0380'));
  await pending;
  assert.deepEqual(store.getState(), { status: 'idle' });
});
