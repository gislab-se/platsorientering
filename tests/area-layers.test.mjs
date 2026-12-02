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

test('bekräftad ritning behåller kommungeometrin som ofylld referens och ersätter bara blått lager', () => {
  const h = harness();
  const reference = h.controller.update(ready(municipality('0184')));
  const first = h.controller.update(ready(drawn()));
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles, [{ fill: false }]);
  assert.equal(reference.behind, true);
  assert.equal(reference.area.geometry, geometry);
  const replacement = h.controller.update(ready(drawn()));
  assert.equal(reference.removed, false);
  assert.equal(first.removed, true);
  assert.equal(replacement.removed, false);
  assert.deepEqual(h.layers.filter(layer => !layer.removed), [reference, replacement]);
});

for (const state of [{ status: 'loading' }, { status: 'idle' },
  { status: 'empty', message: 'Ingen kommun' }, { status: 'error', message: 'Tillfälligt fel' }]) {
  test(`${state.status} rensar både referens och eget område utan kvarvarande lager`, () => {
    const h = harness();
    h.controller.update(ready(municipality('0184')));
    h.controller.update(ready(drawn()));
    assert.equal(h.controller.update(state), undefined);
    assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: false });
    assert.ok(h.layers.every(layer => layer.removed));
    h.controller.update(ready(drawn()));
    assert.equal(h.layers.filter(layer => !layer.removed).length, 1);
  });
}

test('ny kommun ersätter båda tidigare lager med en ny aktiv kommun', () => {
  const h = harness();
  const oldReference = h.controller.update(ready(municipality('0184')));
  const oldDrawn = h.controller.update(ready(drawn()));
  const current = h.controller.update(ready(municipality('0380')));
  assert.equal(oldReference.removed, true);
  assert.equal(oldDrawn.removed, true);
  assert.deepEqual(current.styles, []);
  assert.equal(current.area.selection.municipalityCode, '0380');
  assert.deepEqual(h.layers.filter(layer => !layer.removed), [current]);
});

test('ritning utan tidigare kommun visar bara eget område', () => {
  const h = harness();
  const current = h.controller.update(ready(drawn()));
  assert.deepEqual(h.layers, [current]);
  assert.deepEqual(current.styles, []);
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: true });
});

test('avvisad geometri lämnar lager och fyllning orörda; giltig ritning ändrar bara kartreferensen', async () => {
  const h = harness();
  const selection = createAreaSelection({ lookup: () => assert.fail('Inget punktuppslag'),
    boundary: async code => ({ municipality: { kommunkod: code, kommunnamn: 'Testkommun', attribution: ['Testkälla'] }, geometry }),
  });
  selection.subscribe(h.controller.update);
  await selection.selectMunicipality('0184');
  const reference = h.layers[0];
  const beforeInvalid = h.controller.getLegendState();
  assert.equal(selection.selectDrawnArea(null, drawnGeometryCrs).ok, false);
  assert.equal(h.layers.length, 1);
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles, []);
  assert.deepEqual(h.controller.getLegendState(), beforeInvalid);
  assert.equal(selection.selectDrawnArea(geometry, drawnGeometryCrs).ok, true);
  assert.equal(selection.getState().area.selection.kind, 'drawn');
  assert.equal(selection.getState().area.geometrySource, null);
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles, [{ fill: false }]);
  selection.clear();
  assert.ok(h.layers.every(layer => layer.removed));
});

test('legendmetadata följer vald kommun, referens, borttagning och nytt kommunval utan stale namn', () => {
  const h = harness();
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: false });
  h.controller.update(ready({ ...municipality('0184'), name: 'Solna' }));
  assert.deepEqual(h.controller.getLegendState(), { municipality: { name: 'Solna', role: 'selected' }, hasDrawnArea: false });
  h.controller.update(ready(drawn()));
  assert.deepEqual(h.controller.getLegendState(), { municipality: { name: 'Solna', role: 'reference' }, hasDrawnArea: true });
  h.controller.update({ status: 'idle' }, { keepMunicipalityReference: true });
  assert.deepEqual(h.controller.getLegendState(), { municipality: { name: 'Solna', role: 'reference' }, hasDrawnArea: false });
  h.controller.update(ready(drawn()));
  assert.equal(h.controller.getLegendState().municipality.role, 'reference');
  h.controller.update(ready({ ...municipality('1280'), name: 'Malmö' }));
  assert.deepEqual(h.controller.getLegendState(), { municipality: { name: 'Malmö', role: 'selected' }, hasDrawnArea: false });
  h.controller.update({ status: 'loading' });
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: false });
});

test('legendmetadata lämnas som kopia och vanlig clear rensar både namn och synliga lager', () => {
  const h = harness();
  h.controller.update(ready({ ...municipality('0184'), name: 'Solna' }));
  h.controller.getLegendState().municipality.name = 'Felaktigt namn';
  assert.equal(h.controller.getLegendState().municipality.name, 'Solna');
  h.controller.update(ready(drawn()));
  h.controller.update({ status: 'idle' });
  assert.deepEqual(h.controller.getLegendState(), { municipality: null, hasDrawnArea: false });
});

test('uttrycklig borttagning bevarar ofylld kommunreferens, ny ritning återanvänder den och kommunval rensar den', () => {
  const h = harness();
  const reference = h.controller.update(ready(municipality('0184')));
  const blue = h.controller.update(ready(drawn()));
  h.controller.update({ status: 'idle' }, { keepMunicipalityReference: true });
  assert.equal(blue.removed, true);
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles, [{ fill: false }]);
  assert.deepEqual(h.layers.filter(layer => !layer.removed), [reference]);
  const newBlue = h.controller.update(ready(drawn()));
  assert.deepEqual(h.layers.filter(layer => !layer.removed), [reference, newBlue]);
  h.controller.update({ status: 'loading' });
  assert.ok(h.layers.every(layer => layer.removed));
});

test('borttagning utan kommunreferens lämnar inga lager', () => {
  const h = harness();
  h.controller.update(ready(drawn()));
  h.controller.update({ status: 'idle' }, { keepMunicipalityReference: true });
  assert.ok(h.layers.every(layer => layer.removed));
});

for (const state of [{ status: 'loading' }, { status: 'empty', message: 'Tomt svar' }, { status: 'error', message: 'Fel' }]) {
  test(`referensundantaget gäller inte ${state.status}`, () => {
    const h = harness();
    h.controller.update(ready(municipality('0184')));
    h.controller.update(ready(drawn()));
    h.controller.update(state, { keepMunicipalityReference: true });
    assert.ok(h.layers.every(layer => layer.removed));
  });
}

test('borttagning via riktig val-/statistikprenumeration behåller endast kartreferens utan kommunstatistik', async () => {
  const h = harness();
  const area = createAreaSelection({ lookup: () => assert.fail('Inget punktuppslag'),
    boundary: async code => ({ municipality: { kommunkod: code, kommunnamn: 'Testkommun', attribution: [] }, geometry }),
  });
  let keepReference = false;
  const codes = [], tasks = [];
  const statistics = createMunicipalityStatistics(async code => { codes.push(code); return { municipalityCode: code }; });
  area.subscribe(state => tasks.push(statistics.updateSelection(state)));
  area.subscribe(state => h.controller.update(state, { keepMunicipalityReference: keepReference }));
  await area.selectMunicipality('0184');
  await Promise.all(tasks);
  const reference = h.layers[0];
  area.selectDrawnArea(geometry, drawnGeometryCrs);
  const blue = h.layers[1];
  keepReference = true;
  area.clear();
  keepReference = false;
  assert.deepEqual(area.getState(), { status: 'idle' });
  assert.deepEqual(statistics.getState(), { status: 'idle' });
  assert.deepEqual(codes, ['0184']);
  assert.equal(blue.removed, true);
  assert.equal(reference.removed, false);
  await area.selectMunicipality('0380');
  await Promise.all(tasks);
  assert.equal(reference.removed, true);
  assert.equal(statistics.getState().statistics.municipalityCode, '0380');
  assert.deepEqual(codes, ['0184', '0380']);
});
