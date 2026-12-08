import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlaceSelection } from '../src/state/placeSelection.ts';
import { loadPlacePreview } from '../src/providers/placePreview.ts';

test('Platsval: fyra Fridhem laddas utan automatiskt val', () => {
  const selection = createPlaceSelection();
  assert.equal(selection.getState().selected, null);
  selection.showResults(loadPlacePreview());
  assert.equal(selection.getState().results.places.length, 4);
  assert.equal(selection.getState().selected, null);
});

test('Platsval: samma namn och kommun väljs med exakt källreferens', () => {
  const selection = createPlaceSelection(), data = loadPlacePreview();
  selection.showResults(data);
  for (const place of data.places) {
    assert.equal(selection.select(place.source), true);
    assert.deepEqual(selection.getState().selected, place);
  }
});

test('Platsval: okänd referens ersätter inte senaste plats', () => {
  const selection = createPlaceSelection(), data = loadPlacePreview();
  selection.showResults(data);
  selection.select(data.places[0].source);
  const previous = selection.getState();
  assert.equal(selection.select({ provider: 'osm', objectId: 'node/0' }), false);
  assert.deepEqual(selection.getState(), previous);
});

test('Platsval: provider ingår i referensen, inte bara numeriskt ID', () => {
  const selection = createPlaceSelection(), data = loadPlacePreview();
  const differentSource = structuredClone(data.places[0]);
  differentSource.source.provider = 'syntetisk-annan-källa';
  data.places.push(differentSource);
  selection.showResults(data);
  selection.select(differentSource.source);
  assert.equal(selection.getState().selected.source.provider, 'syntetisk-annan-källa');
});

test('Platsval: rådata, getter och prenumeranter kan inte mutera valt tillstånd', () => {
  const selection = createPlaceSelection(), data = loadPlacePreview();
  selection.showResults(data);
  selection.select(data.places[0].source);
  const original = selection.getState();
  data.places[0].position.coordinates[0] = 0;
  selection.getState().selected.name = 'Ändrat';
  const unsubscribe = selection.subscribe(state => { state.selected.name = 'Prenumerant'; });
  assert.deepEqual(selection.getState(), original);
  unsubscribe();
});

test('Platsval: upprepat val publiceras inte igen och skapar ingen ny resultatrevision', () => {
  const selection = createPlaceSelection(), data = loadPlacePreview();
  selection.showResults(data);
  let notifications = 0;
  selection.subscribe(() => { notifications++; });
  selection.select(data.places[0].source);
  selection.select(data.places[0].source);
  assert.equal(notifications, 2);
  assert.equal(selection.getState().revision, 1);
});

test('Platsval: omladdade resultat bevarar endast ett fortfarande matchande källobjekt', () => {
  const selection = createPlaceSelection(), data = loadPlacePreview();
  selection.showResults(data);
  selection.select(data.places[0].source);
  selection.showResults(data);
  assert.deepEqual(selection.getState().selected, data.places[0]);
  selection.showResults({ ...data, places: [] });
  assert.equal(selection.getState().selected, null);
});
