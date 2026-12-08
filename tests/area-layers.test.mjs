import test from 'node:test';
import assert from 'node:assert/strict';
import { createAreaLayers } from '../src/map/areaLayers.ts';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { drawnGeometryCrs } from '../src/domain/drawnPolygon.ts';
import { createMunicipalityStatistics } from '../src/state/municipalityStatistics.ts';

// Syntetiska geometrier och lagerdubblar; inga API-anrop eller Leaflet-runtime.
const geometry = { type: 'Polygon', coordinates: [[[16, 58], [17, 58], [17, 59], [16, 58]]] };
const municipality = code => ({ id: `municipality:${code}`, name: `Kommun ${code}`,
  selection: { kind: 'municipality', municipalityCode: code }, geometry });
const drawn = () => ({ id: 'drawn:active', name: 'Eget område', selection: { kind: 'drawn' }, geometry });
const ready = area => ({ status: 'ready', area });

function harness() {
  const layers = [];
  const controller = createAreaLayers(area => {
    const layer = { area, removed: false, styles: [], behind: false,
      remove() { this.removed = true; },
      setStyle(style) { this.styles.push(style); },
      bringToBack() { this.behind = true; },
    };
    layers.push(layer);
    return layer;
  });
  return { controller, layers };
}

test('bekräftad ritning behåller samma kommunlager som ofylld referens', () => {
  const h = harness();
  const reference = h.controller.updateMunicipality(ready(municipality('0184')));
  const blue = h.controller.updateDrawnArea(drawn());
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles.at(-1), { fill: false });
  assert.equal(reference.behind, true);
  const nextBlue = h.controller.updateDrawnArea(drawn());
  assert.equal(blue.removed, true);
  assert.equal(nextBlue.removed, false);
  assert.equal(reference.removed, false);
});

test('ny kommun ersätter enbart grönt lager, aldrig blått lager eller dess identitet', () => {
  const h = harness();
  const old = h.controller.updateMunicipality(ready(municipality('0184')));
  const blue = h.controller.updateDrawnArea(drawn());
  const next = h.controller.updateMunicipality(ready(municipality('0380')));
  assert.equal(old.removed, true);
  assert.equal(blue.removed, false);
  assert.deepEqual(next.styles.at(-1), { fill: false });
  assert.deepEqual(h.layers.filter(layer => !layer.removed), [blue, next]);
  assert.deepEqual(h.controller.getLegendState(), {
    municipality: { name: 'Kommun 0380', role: 'reference' }, hasDrawnArea: true,
  });
});

for (const state of [{ status: 'loading' }, { status: 'idle' },
  { status: 'empty', message: 'Tomt' }, { status: 'error', message: 'Fel' }]) {
  test(`${state.status} i kommunkanalen kan inte ta bort eget område`, () => {
    const h = harness();
    h.controller.updateMunicipality(ready(municipality('0184')));
    const blue = h.controller.updateDrawnArea(drawn());
    h.controller.updateMunicipality(state);
    assert.equal(blue.removed, false);
    assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: true });
  });
}

test('oförändrad kommun under laddning/fel återskapar inga lager', () => {
  const h = harness(), area = municipality('0184');
  const green = h.controller.updateMunicipality(ready(area));
  const blue = h.controller.updateDrawnArea(drawn());
  assert.equal(h.controller.updateMunicipality({ ...ready(area), pendingMunicipality: true }), green);
  assert.equal(h.controller.updateMunicipality({ ...ready(area), selectionError: 'HTTP 429' }), green);
  assert.equal(h.layers.length, 2);
  assert.equal(blue.removed, false);
});

test('borttagning lämnar kommunen vald; utan blått lager återgår grönt till vald kommun', () => {
  const h = harness();
  const green = h.controller.updateMunicipality(ready(municipality('0184')));
  const blue = h.controller.updateDrawnArea(drawn());
  h.controller.updateDrawnArea(null);
  assert.equal(blue.removed, true);
  assert.equal(green.removed, false);
  assert.deepEqual(green.styles.at(-1), { fill: true });
  assert.deepEqual(h.controller.getLegendState(), {
    municipality: { name: 'Kommun 0184', role: 'selected' }, hasDrawnArea: false,
  });
});

test('alla legendtillstånd, byte A→B→A och kopierad metadata följer oberoende lager', () => {
  const h = harness();
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: false });
  const blue = h.controller.updateDrawnArea(drawn());
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: true });
  for (const code of ['0184', '0380', '0184']) {
    h.controller.updateMunicipality(ready(municipality(code)));
    assert.deepEqual(h.controller.getLegendState(), {
      municipality: { name: `Kommun ${code}`, role: 'reference' }, hasDrawnArea: true,
    });
    assert.equal(blue.removed, false);
    h.controller.getLegendState().municipality.name = 'Muterat namn';
    assert.equal(h.controller.getLegendState().municipality.name, `Kommun ${code}`);
  }
  h.controller.updateDrawnArea(null);
  assert.equal(h.controller.getLegendState().municipality.role, 'selected');
  h.controller.updateMunicipality({ status: 'idle' });
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: false });
});

test('riktiga oberoende prenumerationer behåller kommun/P4 vid ritning och radering', async () => {
  const h = harness();
  const area = createAreaSelection({ lookup: () => assert.fail('Inget uppslag'),
    boundary: async code => ({ municipality: { kommunkod: code, lanskod: '03', kommunnamn: `Kommun ${code}`, attribution: [] }, geometry }),
  });
  const calls = [], tasks = [];
  const statistics = createMunicipalityStatistics(async code => { calls.push(code); return { municipalityCode: code }; });
  area.subscribe(state => { h.controller.updateMunicipality(state); tasks.push(statistics.updateSelection(state)); });
  area.subscribeDrawnArea(h.controller.updateDrawnArea);
  await area.selectMunicipality('0184'); await Promise.all(tasks);
  const stats = statistics.getState(), green = h.layers[0];
  area.selectDrawnArea(geometry, drawnGeometryCrs);
  const blue = h.layers[1];
  assert.equal(statistics.getState(), stats);
  assert.equal(area.selectDrawnArea(null, drawnGeometryCrs).ok, false);
  assert.equal(blue.removed, false);
  await area.selectMunicipality('0380'); await Promise.all(tasks);
  assert.equal(blue.removed, false);
  assert.equal(green.removed, true);
  const nextStats = statistics.getState();
  assert.equal(nextStats.statistics.municipalityCode, '0380');
  assert.deepEqual(h.controller.getLegendState(), {
    municipality: { name: 'Kommun 0380', role: 'reference' }, hasDrawnArea: true,
  });
  area.clearDrawnArea();
  assert.equal(statistics.getState(), nextStats);
  assert.deepEqual(calls, ['0184', '0380']);
});
