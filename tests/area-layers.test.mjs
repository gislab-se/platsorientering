import test from 'node:test';
import assert from 'node:assert/strict';
import { createAreaLayers } from '../src/map/areaLayers.ts';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { drawnGeometryCrs } from '../src/domain/drawnPolygon.ts';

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
});

test('avvisad geometri lämnar lager och fyllning orörda; giltig ritning ändrar bara kartreferensen', async () => {
  const h = harness();
  const selection = createAreaSelection({ lookup: () => assert.fail('Inget punktuppslag'),
    boundary: async code => ({ municipality: { kommunkod: code, kommunnamn: 'Testkommun', attribution: ['Testkälla'] }, geometry }),
  });
  selection.subscribe(h.controller.update);
  await selection.selectMunicipality('0184');
  const reference = h.layers[0];
  assert.equal(selection.selectDrawnArea(null, drawnGeometryCrs).ok, false);
  assert.equal(h.layers.length, 1);
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles, []);
  assert.equal(selection.selectDrawnArea(geometry, drawnGeometryCrs).ok, true);
  assert.equal(selection.getState().area.selection.kind, 'drawn');
  assert.equal(selection.getState().area.geometrySource, null);
  assert.equal(reference.removed, false);
  assert.deepEqual(reference.styles, [{ fill: false }]);
  selection.clear();
  assert.ok(h.layers.every(layer => layer.removed));
});
