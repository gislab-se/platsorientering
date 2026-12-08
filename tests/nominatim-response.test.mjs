import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseNominatimPlaces } from '../src/providers/nominatimResponse.ts';
import { ValidationError } from '../src/domain/validation.ts';

// Bearbetat observationsutdrag, inte ett nytt liveanrop. Proven muterar endast kopior.
const observed = JSON.parse(readFileSync(new URL('./fixtures/nominatim-fridhem-vallentuna.observed.json', import.meta.url), 'utf8'));
const sample = () => structuredClone(observed);

test('Nominatim: fyra Fridhem behåller egna källreferenser, kontexter och punkter', () => {
  const result = parseNominatimPlaces(sample());
  assert.equal(result.places.length, 4);
  assert.equal(new Set(result.places.map(p => p.source.objectId)).size, 4);
  assert.equal(new Set(result.places.map(p => p.context)).size, 4);
  assert.ok(result.places.every(p => p.name === 'Fridhem' && p.municipality === 'Vallentuna kommun'
    && p.county === 'Stockholms län' && p.type === 'isolated_dwelling'));
  assert.deepEqual(result.places.map(p => p.position.coordinates), [
    [18.0296642, 59.5836205], [18.0121762, 59.5523582],
    [18.2680696, 59.5766291], [18.3227706, 59.6094442],
  ]);
  assert.equal(result.places[0].source.url, 'https://www.openstreetmap.org/node/5206285494');
  assert.equal(result.completeness.status, 'unknown');
  assert.match(result.attribution[0], /OpenStreetMap contributors/);
  assert.equal(result.licenseUrl, 'https://www.openstreetmap.org/copyright');
});

test('Nominatim: ändrad ordning ger samma källreferenser, aldrig indexbaserade ID', () => {
  const input = sample();
  const forward = parseNominatimPlaces(input).places;
  input.features.reverse();
  assert.deepEqual(parseNominatimPlaces(input).places, [...forward].reverse());
});

test('Nominatim: samma namn/position med olika OSM-ID slås inte ihop', () => {
  const input = sample();
  input.features[1].geometry = structuredClone(input.features[0].geometry);
  assert.equal(parseNominatimPlaces(input).places.length, 4);
});

test('Nominatim: utdata lånar inte muterbara koordinater från råsvaret', () => {
  const input = sample();
  const result = parseNominatimPlaces(input);
  input.features[0].geometry.coordinates[0] = 0;
  input.features[0].properties.address.municipality = 'Ändrad';
  assert.equal(result.places[0].position.coordinates[0], 18.0296642);
  assert.equal(result.places[0].municipality, 'Vallentuna kommun');
});

test('Nominatim: saknade adressfält blir null, aldrig påhittad kommun eller län', () => {
  const input = sample();
  delete input.features[0].properties.address;
  const place = parseNominatimPlaces(input).places[0];
  assert.equal(place.municipality, null);
  assert.equal(place.county, null);
  assert.equal('municipalityCode' in place, false);
});

test('Nominatim: gata och stadsdel filtreras bort, administrativ tätort kan behållas', () => {
  const input = sample();
  Object.assign(input.features[0].properties, { category: 'highway', type: 'service' });
  Object.assign(input.features[1].properties, { category: 'boundary', type: 'administrative', addresstype: 'city_district' });
  Object.assign(input.features[2].properties, { category: 'boundary', type: 'administrative', addresstype: 'city', osm_type: 'relation' });
  const places = parseNominatimPlaces(input).places;
  assert.equal(places.length, 2);
  assert.equal(places[0].type, 'city');
  assert.equal(places[0].source.objectId, 'relation/5248546753');
});

test('Nominatim: tomt eller helt bortfiltrerat svar påstår inte att platsen saknas', () => {
  const input = sample();
  input.features = [];
  assert.deepEqual(parseNominatimPlaces(input).places, []);
  assert.equal(parseNominatimPlaces(input).completeness.status, 'unknown');
  input.features = [sample().features[0]];
  input.features[0].properties.type = 'locality';
  assert.deepEqual(parseNominatimPlaces(input).places, []);
});

for (const coordinates of [[NaN, 59], [18, Infinity], [181, 59], [18, 91], ['18', 59], [18], [18, 59, NaN]]) {
  test(`Nominatim: avvisar ogiltiga koordinater ${String(coordinates)}`, () => {
    const input = sample();
    input.features[0].geometry.coordinates = coordinates;
    assert.throws(() => parseNominatimPlaces(input), ValidationError);
  });
}

test('Nominatim: eventuell höjd tas bort utan ändrad longitud/latitud', () => {
  const input = sample();
  input.features[0].geometry.coordinates.push(50);
  assert.deepEqual(parseNominatimPlaces(input).places[0].position.coordinates, [18.0296642, 59.5836205]);
});

for (const location of ['collection', 'feature', 'geometry']) {
  test(`Nominatim: avvisar alternativ CRS-märkning på ${location}`, () => {
    const input = sample();
    const target = location === 'collection' ? input
      : location === 'feature' ? input.features[0] : input.features[0].geometry;
    target.crs = { type: 'name', properties: { name: 'EPSG:3006' } };
    assert.throws(() => parseNominatimPlaces(input), ValidationError);
  });
}

for (const id of [undefined, 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '1/2', '']) {
  test(`Nominatim: avvisar saknat eller oexakt OSM-ID ${String(id)}`, () => {
    const input = sample();
    input.features[0].properties.osm_id = id;
    assert.throws(() => parseNominatimPlaces(input), ValidationError);
  });
}

test('Nominatim: OSM-ID som sträng bevaras exakt utan place_id-fallback', () => {
  const input = sample();
  input.features[0].properties.osm_id = '9007199254740993';
  input.features[0].properties.place_id = 123;
  assert.equal(parseNominatimPlaces(input).places[0].source.objectId, 'node/9007199254740993');
  delete input.features[0].properties.osm_id;
  assert.throws(() => parseNominatimPlaces(input), ValidationError);
});

for (const mutate of [
  v => { v.type = 'results'; },
  v => { v.features = {}; },
  v => { v.features[0].type = 'Point'; },
  v => { v.features[0].geometry.type = 'Polygon'; },
  v => { v.features[0].properties.osm_type = 'unknown'; },
  v => { v.features[0].properties.name = ''; },
  v => { delete v.licence; },
]) {
  test(`Nominatim: avvisar felaktig struktur (${mutate.toString()})`, () => {
    const input = sample();
    mutate(input);
    assert.throws(() => parseNominatimPlaces(input), ValidationError);
  });
}
