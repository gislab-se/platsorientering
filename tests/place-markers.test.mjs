import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlaceMarkers } from '../src/map/placeMarkers.ts';
import { createPlaceSelection } from '../src/state/placeSelection.ts';
import { loadPlacePreview } from '../src/providers/placePreview.ts';

function setup() {
  const selection = createPlaceSelection(), markers = [], centers = [];
  const controller = createPlaceMarkers({
    createMarker(place, click) {
      const marker = { place, click, removed: false, selected: false, interactive: true,
        remove() { this.removed = true; },
        setSelected(value) { this.selected = value; },
        setInteractive(value) { this.interactive = value; },
      };
      markers.push(marker);
      return marker;
    },
    onSelect: place => selection.select(place.source),
    center: position => centers.push(position),
  });
  selection.subscribe(state => controller.update(state));
  selection.showResults(loadPlacePreview());
  return { selection, markers, centers, controller };
}

test('Platsmarkörer: fyra skilda referenser ger fyra markörer utan automatisk centrering', () => {
  const h = setup();
  assert.equal(h.markers.length, 4);
  assert.equal(h.centers.length, 0);
  assert.equal(h.selection.getState().selected, null);
});

test('Platsmarkörer: klick väljer motsvarande plats och centrerar dess dokumenterade punkt', () => {
  const h = setup();
  h.markers[2].click();
  assert.equal(h.selection.getState().selected.source.objectId, 'node/5248546753');
  assert.deepEqual(h.centers[0].coordinates, [18.2680696, 59.5766291]);
  assert.deepEqual(h.markers.map(m => m.selected), [false, false, true, false]);
});

test('Platsmarkörer: listval uppdaterar samma markörer utan borttagning eller förlorat fokus', () => {
  const h = setup();
  h.selection.select(h.markers[1].place.source);
  assert.equal(h.markers.length, 4);
  assert.ok(h.markers.every(m => !m.removed));
  assert.equal(h.markers[1].selected, true);
  h.markers[1].click();
  assert.equal(h.centers.length, 1);
});

test('Platsmarkörer: ritspärr stoppar val och interaktion utan ändrade punkter', () => {
  const h = setup();
  h.controller.setBlocked(true);
  h.markers[0].click();
  assert.equal(h.selection.getState().selected, null);
  assert.equal(h.centers.length, 0);
  assert.ok(h.markers.every(m => !m.interactive));
  h.controller.setBlocked(false);
  h.markers[0].click();
  assert.equal(h.selection.getState().selected.source.objectId, 'node/5206285494');
});

test('Platsmarkörer: uppdaterade provdata återskapar bara egna markörer och destroy tar bort dem', () => {
  const h = setup();
  h.selection.showResults(loadPlacePreview());
  assert.equal(h.markers.length, 8);
  assert.ok(h.markers.slice(0, 4).every(m => m.removed));
  assert.ok(h.markers.slice(4).every(m => !m.removed));
  h.controller.destroy();
  assert.ok(h.markers.every(m => m.removed));
});
