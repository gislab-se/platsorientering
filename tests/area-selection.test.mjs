import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { parseMunicipalityBoundary } from '../src/providers/municipalityBoundary.ts';
import { BoundaryRateLimitError } from '../src/providers/municipalityBoundary.ts';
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

test('nytt val behåller bekräftad kommun medan svaret väntar', async () => {
  const wait = deferred();
  const store = create({ boundary: code => code === '0380' ? Promise.resolve(boundary(code)) : wait.promise });
  await store.selectMunicipality('0380');
  const previous = store.getState().area;
  const next = store.selectMunicipality('0180');
  assert.equal(store.getState().area, previous);
  assert.equal(store.getState().pendingMunicipality, true);
  wait.resolve(boundary('0180'));
  await next;
  assert.equal(store.getState().area.selection.municipalityCode, '0180');
});

test('tomt kartuppslag behåller tidigare kommun och hämtar ingen ny polygon', async () => {
  const calls = [];
  const store = create({ lookup: async () => emptyLookup(), boundary: async code => {
    calls.push(code); return boundary(code);
  } });
  await store.selectMunicipality('0380');
  await store.selectMunicipality({ lat: 0, lon: 0 });
  assert.equal(store.getState().area.selection.municipalityCode, '0380');
  assert.match(store.getState().selectionError, /Ingen kommun/);
  assert.deepEqual(calls, ['0380']);
});

test('polygonfel behåller tidigare kommun och visar felet', async () => {
  const store = create({ boundary: async code => {
    if (code === '0180') throw new Error('Syntetiskt nätverksfel');
    return boundary(code);
  } });
  await store.selectMunicipality('0380');
  await store.selectMunicipality('0180');
  assert.equal(store.getState().area.selection.municipalityCode, '0380');
  assert.equal(store.getState().selectionError, 'Syntetiskt nätverksfel');
});

test('uppslagsfel behåller bekräftad kommun', async () => {
  const store = create({ lookup: async () => ({ status: 'error', error: {
    kind: 'network', message: 'Uppslag misslyckades', httpStatus: null,
  } }) });
  await store.selectMunicipality('0380');
  await store.selectMunicipality({ lat: 59, lon: 18 });
  assert.equal(store.getState().area.selection.municipalityCode, '0380');
  assert.equal(store.getState().selectionError, 'Uppslag misslyckades');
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
  const area = store.getDrawnArea();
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
  const previous = store.getDrawnArea();
  const withHole = drawnPolygon();
  withHole.coordinates.push([[16.2, 58.2], [16.2, 58.4], [16.4, 58.4], [16.4, 58.2], [16.2, 58.2]]);
  const replacement = { type: 'MultiPolygon', coordinates: [withHole.coordinates,
    [[[18, 58], [19, 58], [19, 59], [18, 58]]]] };
  assert.deepEqual(store.selectDrawnArea(replacement, drawnCrs), { ok: true });
  assert.deepEqual(store.getDrawnArea().geometry, replacement);
  assert.equal(store.getDrawnArea().id, previous.id, 'Samma aktiva område uppdateras');
  assert.deepEqual(previous.geometry, drawnPolygon(), 'Föregående geometri muteras inte');
});

test('kommun och eget område har separata prenumerationer och oberoende rensning', async () => {
  const store = create();
  const municipalities = [], polygons = [];
  store.subscribe(state => municipalities.push(state));
  const unsubscribe = store.subscribeDrawnArea(area => polygons.push(area));
  await store.selectMunicipality('0380');
  store.selectDrawnArea(drawnPolygon(), drawnCrs);
  const blue = store.getDrawnArea(), count = municipalities.length;
  await store.selectMunicipality('0180');
  assert.equal(store.getDrawnArea(), blue);
  assert.equal(polygons.length, 2, 'Kommunval får inte publicera ett polygonbyte');
  const selected = store.getState();
  store.clearDrawnArea();
  assert.equal(store.getState(), selected);
  assert.equal(store.getDrawnArea(), null);
  assert.equal(municipalities.length, count + 2);
  unsubscribe();
  store.selectDrawnArea(drawnPolygon(), drawnCrs);
  const restored = store.getDrawnArea();
  store.clear();
  assert.equal(store.getDrawnArea(), restored, 'Kommunrensning får inte radera eget område');
  assert.equal(polygons.length, 3);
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
    const previous = store.getState(), previousDrawn = store.getDrawnArea();
    const notifications = [];
    const unsubscribe = store.subscribe(state => notifications.push(state));
    for (const [geometry, crs] of invalid) {
      const result = store.selectDrawnArea(geometry, crs);
      assert.equal(result.ok, false);
      assert.match(result.message, /Det ritade området kunde inte väljas:/);
      assert.equal(store.getState(), previous);
      assert.equal(store.getDrawnArea(), previousDrawn);
    }
    assert.deepEqual(notifications, [previous]);
    unsubscribe();
  }
});

for (const valid of [false, true]) {
  test(`ritning (valid=${valid}) kan inte avbryta eller ändra parallellt kommunval`, async () => {
    const wait = deferred();
    let signal;
    const store = create({ boundary: (_code, currentSignal) => { signal = currentSignal; return wait.promise; } });
    const pending = store.selectMunicipality('0380');
    const result = store.selectDrawnArea(valid ? drawnPolygon() : null, drawnCrs);
    assert.equal(result.ok, valid);
    const blue = store.getDrawnArea();
    store.clearDrawnArea();
    assert.equal(signal.aborted, false);
    if (valid) store.selectDrawnArea(blue.geometry, drawnCrs);
    wait.resolve(boundary('0380')); await pending;
    assert.equal(store.getState().area.selection.municipalityCode, '0380');
    assert.deepEqual(store.getDrawnArea()?.geometry ?? null, valid ? drawnPolygon() : null);
  });
}

for (const outcome of ['resolve', 'reject']) {
  test(`clear avbryter kommungränsanrop och ignorerar sent ${outcome} utan att radera blått`, async () => {
    const wait = deferred();
    let signal;
    const store = create({ boundary: (_code, currentSignal) => { signal = currentSignal; return wait.promise; } });
    store.selectDrawnArea(drawnPolygon(), drawnCrs);
    const blue = store.getDrawnArea();
    const pending = store.selectMunicipality('0380');
    store.clear();
    assert.equal(signal.aborted, true);
    const expected = store.getState();
    if (outcome === 'resolve') wait.resolve(boundary('0380'));
    else wait.reject(new Error('Sent kommungränsfel'));
    await pending;
    assert.equal(store.getState(), expected);
    assert.equal(store.getDrawnArea(), blue);
  });
}

for (const outcome of ['ready', 'empty', 'error', 'reject']) {
  test(`eget område påverkas inte av parallellt kommunuppslag (${outcome})`, async () => {
    const wait = deferred();
    const store = create({ lookup: () => wait.promise });
    const pending = store.selectMunicipality({ lat: 59, lon: 18 });
    store.selectDrawnArea(drawnPolygon(), drawnCrs);
    const blue = store.getDrawnArea();
    if (outcome === 'reject') wait.reject(new Error('Uppslagsfel'));
    else wait.resolve(outcome === 'ready' ? readyLookup('0380') : outcome === 'empty'
      ? emptyLookup() : { status: 'error', error: { message: 'Uppslagsfel' } });
    await pending;
    assert.equal(store.getDrawnArea(), blue);
    assert.equal(store.getState().status, outcome === 'ready' ? 'ready' : outcome === 'empty' ? 'empty' : 'error');
  });
}

test('upprepade samtidiga kodval delar valarbete utan ny laddning eller abort', async () => {
  const wait = deferred(), calls = [], states = [];
  const store = create({ boundary: (code, signal) => { calls.push({ code, signal }); return wait.promise; } });
  store.subscribe(state => states.push(state));
  const first = store.selectMunicipality('0380'), second = store.selectMunicipality('0380');
  assert.equal(first, second);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].signal.aborted, false);
  wait.resolve(boundary('0380')); await Promise.all([first, second]);
  assert.deepEqual(states.map(state => state.status), ['idle', 'loading', 'ready']);
});

test('A→B→A använder cache och bevarar ursprunglig hämtningstid', async () => {
  const calls = [], store = create({ boundary: async code => { calls.push(code); return boundary(code); } });
  await store.selectMunicipality('0380');
  const original = store.getState().area.geometrySource.retrievedAt;
  await store.selectMunicipality('0180'); await store.selectMunicipality('0380');
  assert.deepEqual(calls, ['0380', '0180']);
  assert.deepEqual(store.getState().area.geometrySource.retrievedAt, original);
});

test('snabbt A→B→A ignorerar avbrutna svar och cachar bara senaste framgången', async () => {
  const calls = [], waits = [deferred(), deferred(), deferred()];
  const store = create({ boundary: (code, signal) => { const index = calls.length; calls.push({ code, signal }); return waits[index].promise; } });
  store.selectDrawnArea(drawnPolygon(), drawnCrs);
  const blue = store.getDrawnArea();
  const oldA = store.selectMunicipality('0380'), oldB = store.selectMunicipality('0180'), current = store.selectMunicipality('0380');
  assert.ok(calls[0].signal.aborted && calls[1].signal.aborted);
  waits[2].resolve(boundary('0380', 'Senast')); await current;
  waits[0].resolve(boundary('0380', 'Gammalt')); waits[1].reject(new Error('Gammalt fel'));
  await Promise.all([oldA, oldB]);
  assert.equal(store.getState().area.name, 'Senast');
  assert.equal(store.getDrawnArea(), blue);
  await store.selectMunicipality('0380');
  assert.equal(calls.length, 3);
  assert.equal(store.getState().area.name, 'Senast');
});

for (const [name, overrides] of [
  ['429', { boundary: async () => { throw new BoundaryRateLimitError(Date.now() + 60000); } }],
  ['nätverksfel', { boundary: async () => { throw new Error('Nätverksfel'); } }],
  ['tomt uppslag', { lookup: async () => emptyLookup() }],
  ['uppslagsfel', { lookup: async () => { throw new Error('Uppslagsfel'); } }],
]) {
  for (const withMunicipality of [false, true]) {
    test(`${name} bevarar blå polygon och eventuell tidigare kommun (${withMunicipality})`, async () => {
      let fail = false;
      const store = create({
        boundary: (...args) => fail && overrides.boundary ? overrides.boundary(...args) : Promise.resolve(boundary(args[0])),
        lookup: (...args) => fail && overrides.lookup ? overrides.lookup(...args) : Promise.resolve(readyLookup('0180')),
      });
      if (withMunicipality) await store.selectMunicipality('0380');
      store.selectDrawnArea(drawnPolygon(), drawnCrs);
      const blue = store.getDrawnArea(), previous = store.getState();
      fail = true;
      await store.selectMunicipality(overrides.lookup ? { lat: 59, lon: 18 } : '0180');
      assert.equal(store.getDrawnArea(), blue);
      if (withMunicipality) {
        assert.equal(store.getState().area, previous.area);
        assert.ok(store.getState().selectionError);
        assert.equal(store.getState().pendingMunicipality, undefined);
      } else assert.equal(store.getState().status, name === 'tomt uppslag' ? 'empty' : 'error');
    });
  }
}

test('lyckat kommunbyte A→B→A bevarar exakt bekräftad polygon utan polygonnotifieringar', async () => {
  const store = create();
  await store.selectMunicipality('0184');
  store.selectDrawnArea(drawnPolygon(), drawnCrs);
  const blue = store.getDrawnArea(), updates = [];
  store.subscribeDrawnArea(area => updates.push(area));
  await store.selectMunicipality('0380');
  assert.equal(store.getState().area.selection.municipalityCode, '0380');
  assert.equal(store.getDrawnArea(), blue);
  await store.selectMunicipality('0184');
  assert.equal(store.getState().area.selection.municipalityCode, '0184');
  assert.equal(store.getDrawnArea(), blue);
  assert.deepEqual(updates, [blue]);
});

test('gräns-429 spärrar inte cache; en cachad kommun publiceras som vanlig kommun', async t => {
  const base = Date.UTC(2026, 11, 4);
  t.mock.method(Date, 'now', () => base);
  const calls = [];
  const store = create({ boundary: async code => {
    calls.push(code); if (code === '0180') throw new BoundaryRateLimitError(base + 60000);
    return boundary(code);
  } });
  await store.selectMunicipality('0380'); await store.selectMunicipality('0180');
  assert.ok(store.getState().selectionError);
  await store.selectMunicipality('1280'); assert.ok(store.getState().selectionError);
  await store.selectMunicipality('0380');
  assert.equal(store.getState().area.selection.municipalityCode, '0380');
  assert.deepEqual(calls, ['0380', '0180']);
});
