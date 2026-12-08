import test from 'node:test';
import assert from 'node:assert/strict';
import { createMunicipalityStatistics } from '../src/state/municipalityStatistics.ts';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { BoundaryRateLimitError } from '../src/providers/municipalityBoundary.ts';

const selection = (code = '0380') => ({ status: 'ready', area: {
  name: `Kommun ${code}`, selection: { kind: 'municipality', municipalityCode: code },
} });
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

test('statistik följer bekräftad kod och laddar, utan eget kommunval', async () => {
  const states = [];
  const store = createMunicipalityStatistics(async (code, signal) => {
    assert.equal(code, '0380');
    assert.equal(signal.aborted, false);
    return { municipalityCode: code };
  });
  store.subscribe(state => states.push(state.status));
  await store.updateSelection(selection());
  assert.deepEqual(states, ['idle', 'loading', 'ready']);
  assert.equal(store.getState().municipality.code, '0380');
});

test('laddning, tomt, fel och idle i P3 rensar statistik utan nya SCB-anrop', async () => {
  let calls = 0;
  const store = createMunicipalityStatistics(async code => { calls++; return { municipalityCode: code }; });
  for (const state of [{ status: 'loading' }, { status: 'empty', message: 'Ingen kommun' },
    { status: 'error', message: 'Gränsfel' }, { status: 'idle' }]) {
    await store.updateSelection(selection());
    await store.updateSelection(state);
    assert.deepEqual(store.getState(), { status: 'idle' });
  }
  assert.equal(calls, 4);
});

test('nytt val avbryter statistik och rensar föregående resultat omedelbart', async () => {
  let previousSignal;
  const wait = deferred();
  const store = createMunicipalityStatistics((code, signal) => {
    if (code === '0380') { previousSignal = signal; return Promise.resolve({ municipalityCode: code }); }
    return wait.promise;
  });
  await store.updateSelection(selection());
  const next = store.updateSelection(selection('1280'));
  assert.equal(previousSignal.aborted, true);
  assert.equal(store.getState().status, 'loading');
  assert.equal(store.getState().municipality.code, '1280');
  assert.equal('statistics' in store.getState(), false);
  wait.resolve({ municipalityCode: '1280' });
  await next;
});

for (const outcome of ['resolve', 'reject']) {
  test(`sent SCB-${outcome} kan inte ersätta nyare kommun eller rensat val`, async () => {
    for (const nextSelection of [selection('1280'), { status: 'loading' }]) {
      const old = deferred();
      const store = createMunicipalityStatistics(code => code === '0380' ? old.promise : Promise.resolve({ municipalityCode: code }));
      const first = store.updateSelection(selection());
      await store.updateSelection(nextSelection);
      const expected = store.getState();
      if (outcome === 'resolve') old.resolve({ municipalityCode: '0380' });
      else old.reject(new Error('Gammalt fel'));
      await first;
      assert.deepEqual(store.getState(), expected);
    }
  });
}

test('fel visas utan gammal statistik, fel kommunkod avvisas och nytt val kan återhämta', async () => {
  let mode = 'network';
  const store = createMunicipalityStatistics(async code => {
    if (mode === 'network') throw new Error('SCB kunde inte nås.');
    return { municipalityCode: mode === 'wrong' ? '1280' : code };
  });
  await store.updateSelection(selection());
  assert.equal(store.getState().message, 'SCB kunde inte nås.');
  assert.equal('statistics' in store.getState(), false);
  mode = 'wrong';
  await store.updateSelection(selection());
  assert.equal(store.getState().message, 'SCB-svaret gäller en annan kommun.');
  mode = 'ready';
  await store.updateSelection(selection());
  assert.equal(store.getState().status, 'ready');
});

test('samma P3-prenumeration ger statistik efter sökval och kartval; SCB-fel ändrar inte P3', async () => {
  const codes = [];
  const area = createAreaSelection({
    lookup: async () => ({ status: 'ready', data: { kommunkod: '1280', attribution: [] } }),
    boundary: async code => ({ municipality: { kommunkod: code, lanskod: '03', kommunnamn: `Kommun ${code}`, attribution: [] },
      geometry: drawnPolygon() }),
  });
  const statistics = createMunicipalityStatistics(async code => { codes.push(code); throw new Error('SCB-fel'); });
  const tasks = [];
  const unsubscribe = area.subscribe(state => tasks.push(statistics.updateSelection(state)));
  await area.selectMunicipality('0380');
  await Promise.all(tasks);
  assert.equal(area.getState().status, 'ready');
  assert.equal(statistics.getState().status, 'error');
  await area.selectMunicipality({ lat: 59, lon: 18 });
  await Promise.all(tasks);
  assert.deepEqual(codes, ['0380', '1280']);
  assert.equal(area.getState().area.selection.municipalityCode, '1280');
  unsubscribe();
});

const drawnCrs = { status: 'known', identifier: 'EPSG:4326', axisOrder: 'longitude-latitude' };
const drawnPolygon = () => ({ type: 'Polygon', coordinates: [
  [[16, 58], [17, 58], [17, 59], [16, 58]],
] });
const createAreas = () => createAreaSelection({
  lookup: () => assert.fail('Inget kommunuppslag för kodval eller ritad geometri'),
  boundary: async code => ({
    municipality: { kommunkod: code, lanskod: '03', kommunnamn: `Kommun ${code}`, attribution: [] },
    geometry: drawnPolygon(),
  }),
});

test('gräns-429 spärrar inte SCB/P4 för en cachad kommun', async () => {
  const boundaryCalls = [], scbCalls = [];
  const area = createAreaSelection({ lookup: () => assert.fail('Inget uppslag'), boundary: async code => {
    boundaryCalls.push(code);
    if (code === '1280') throw new BoundaryRateLimitError(Date.now() + 60000);
    return { municipality: { kommunkod: code, lanskod: '03', kommunnamn: 'Testkommun', attribution: [] }, geometry: drawnPolygon() };
  } });
  const stats = createMunicipalityStatistics(async code => { scbCalls.push(code); return { municipalityCode: code }; });
  const tasks = [];
  area.subscribe(state => tasks.push(stats.updateSelection(state)));
  await area.selectMunicipality('0380'); await Promise.all(tasks);
  await area.selectMunicipality('1280'); await Promise.all(tasks);
  assert.equal(area.getState().status, 'ready');
  assert.match(area.getState().selectionError, /429/);
  await area.selectMunicipality('0380'); await Promise.all(tasks);
  assert.equal(stats.getState().status, 'ready');
  assert.deepEqual(boundaryCalls, ['0380', '1280']);
  assert.deepEqual(scbCalls, ['0380', '0380']);
});

test('verklig kommunkanal bevarar exakt P4-statistik vid ritning, redigering och radering', async () => {
  const area = createAreas();
  const codes = [];
  const statistics = createMunicipalityStatistics(async code => {
    codes.push(code); return { municipalityCode: code };
  });
  const tasks = [];
  const unsubscribe = area.subscribe(state => tasks.push(statistics.updateSelection(state)));
  await area.selectMunicipality('0380');
  await Promise.all(tasks);
  assert.equal(statistics.getState().status, 'ready');
  const previousStats = statistics.getState();
  area.selectDrawnArea(drawnPolygon(), drawnCrs);
  assert.equal(statistics.getState(), previousStats);
  const edited = drawnPolygon();
  edited.coordinates[0][1][0] = 18;
  area.selectDrawnArea(edited, drawnCrs);
  assert.equal(statistics.getState(), previousStats);
  area.clearDrawnArea();
  assert.equal(statistics.getState(), previousStats);
  assert.deepEqual(codes, ['0380'], 'Ritning får inte starta nya SCB-anrop');
  await area.selectMunicipality('0180');
  await Promise.all(tasks);
  assert.equal(statistics.getState().statistics.municipalityCode, '0180');
  assert.deepEqual(codes, ['0380', '0180']);
  unsubscribe();
});

for (const outcome of ['resolve', 'reject']) {
  test(`kommunbyte ignorerar sent SCB-${outcome} medan blå polygon består`, async () => {
    const wait = deferred(), area = createAreas(), codes = [];
    let oldSignal;
    const statistics = createMunicipalityStatistics((code, signal) => {
      codes.push(code);
      if (code === '0380') { oldSignal = signal; return wait.promise; }
      return Promise.resolve({ municipalityCode: code });
    });
    const tasks = [];
    area.subscribe(state => tasks.push(statistics.updateSelection(state)));
    await area.selectMunicipality('0380');
    area.selectDrawnArea(drawnPolygon(), drawnCrs);
    const blue = area.getDrawnArea();
    assert.equal(oldSignal.aborted, false, 'Polygonval får inte avbryta kommunens statistik');
    await area.selectMunicipality('0180');
    assert.equal(oldSignal.aborted, true);
    if (outcome === 'resolve') wait.resolve({ municipalityCode: '0380' });
    else wait.reject(new Error('Gammalt SCB-fel'));
    await Promise.all(tasks);
    assert.equal(statistics.getState().statistics.municipalityCode, '0180');
    assert.equal(area.getDrawnArea(), blue);
    assert.deepEqual(codes, ['0380', '0180']);
  });
}

test('kommunfel behåller färdig P4 och startar inte om SCB under väntan eller fel', async () => {
  const wait = deferred(), codes = [];
  const area = createAreaSelection({ lookup: () => assert.fail('Inget uppslag'), boundary: code => code === '0380'
    ? Promise.resolve({ municipality: { kommunkod: code, lanskod: '03', kommunnamn: 'A', attribution: [] }, geometry: drawnPolygon() }) : wait.promise });
  const statistics = createMunicipalityStatistics(async code => { codes.push(code); return { municipalityCode: code }; });
  const tasks = [];
  area.subscribe(state => tasks.push(statistics.updateSelection(state)));
  await area.selectMunicipality('0380'); await Promise.all(tasks);
  const previous = statistics.getState();
  const pending = area.selectMunicipality('0180');
  assert.equal(statistics.getState(), previous);
  wait.reject(new BoundaryRateLimitError(Date.now() + 60000));
  await pending; await Promise.all(tasks);
  assert.equal(statistics.getState(), previous);
  assert.deepEqual(codes, ['0380']);
});

test('pågående P4 för tidigare kommun kan slutföras även när nästa gränsval misslyckas', async () => {
  const wait = deferred(), area = createAreaSelection({ lookup: () => assert.fail('Inget uppslag'), boundary: async code => {
    if (code === '0180') throw new Error('Tillfälligt fel');
    return { municipality: { kommunkod: code, lanskod: '03', kommunnamn: 'Tidigare kommun', attribution: [] }, geometry: drawnPolygon() };
  } });
  let signal, calls = 0;
  const statistics = createMunicipalityStatistics((_code, currentSignal) => {
    signal = currentSignal; calls++; return wait.promise;
  });
  const tasks = [];
  area.subscribe(state => tasks.push(statistics.updateSelection(state)));
  await area.selectMunicipality('0380');
  await area.selectMunicipality('0180');
  assert.equal(signal.aborted, false);
  wait.resolve({ municipalityCode: '0380' }); await Promise.all(tasks);
  assert.equal(statistics.getState().statistics.municipalityCode, '0380');
  assert.equal(calls, 1);
});

test('avvisad ritad geometri bevarar både kommunval och färdig P4-statistik', async () => {
  const area = createAreas();
  let calls = 0;
  const statistics = createMunicipalityStatistics(async code => {
    calls++; return { municipalityCode: code };
  });
  const tasks = [];
  const unsubscribe = area.subscribe(state => tasks.push(statistics.updateSelection(state)));
  await area.selectMunicipality('0380');
  await Promise.all(tasks);
  const previousArea = area.getState();
  const previousStatistics = statistics.getState();
  assert.equal(area.selectDrawnArea({ type: 'Polygon', coordinates: [] }, drawnCrs).ok, false);
  assert.equal(area.getState(), previousArea);
  assert.equal(statistics.getState(), previousStatistics);
  assert.equal(calls, 1);
  unsubscribe();
});
