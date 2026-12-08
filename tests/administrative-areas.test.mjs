import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAdministrativeArea, parseRegionalOrganization, administrativeMetadataStatus } from '../src/domain/administrativeAreas.ts';
import { ValidationError } from '../src/domain/validation.ts';
import { municipalityDirectory } from '../src/data/municipalities.ts';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { parseMunicipalityBoundary } from '../src/providers/municipalityBoundary.ts';

// Endast koder/namn kommer från befintlig SCB-kodlista. ALLA geometrier, läns-/org-ID:n,
// källor och kända årgångar nedan är syntetiska testvärden, inga nya källkontroller.
const crs = { status: 'known', identifier: 'EPSG:4326', axisOrder: 'longitude-latitude' };
const unknown = () => ({ status: 'unknown', reason: 'Inte bekräftat i detta underlag.' });
const known = value => ({ status: 'known', value });
const geometry = () => ({ type: 'Polygon', coordinates: [[[17, 59], [18, 59], [18, 60], [17, 59]]] });
const source = () => ({
  provider: 'SYNTETISK testkälla', dataset: 'SYNTETISKA gränser', sourceUrl: 'https://example.invalid/boundaries',
  license: unknown(), attribution: known(['SYNTETISKT testunderlag']), referenceTime: unknown(),
  retrievedAt: known('2026-12-08'), sourceCrs: crs,
  geographicCoverage: known({ description: 'Syntetiskt testområde', limitations: ['Ingen verklig administrativ geometri'] }),
});
const member = (code = '0380') => ({
  id: `municipality:${code}`, name: municipalityDirectory.find(entry => entry.code === code)?.name ?? 'Okänd testkod',
  selection: { kind: 'municipality', municipalityCode: code }, geometry: geometry(),
  geometryVintage: unknown(), geometrySource: source(),
});
const input = () => ({ kind: 'municipality-set', members: [member('0380'), member('0184')] });
const county = () => ({ kind: 'county', name: 'Syntetiskt testlän', identifier: unknown(),
  geometry: geometry(), geometryVintage: unknown(), geometrySource: source() });
const parse = value => parseAdministrativeArea(value, crs);
const completeMembers = () => {
  const value = input();
  value.members.forEach(m => { m.geometryVintage = known('2025'); });
  return value;
};

test('Administrativa områden: befintliga kommunkoder och geometrier bevaras utan gissad årgång', () => {
  const value = input(), snapshot = structuredClone(value), area = parse(value);
  assert.equal(area.kind, 'municipality-set');
  assert.deepEqual(area.members.map(m => m.selection.municipalityCode), ['0184', '0380']);
  assert.ok(area.members.every(m => m.geometryVintage.status === 'unknown'));
  assert.deepEqual(area.members[0].geometry, snapshot.members[1].geometry);
  assert.deepEqual(value, snapshot);
  const status = administrativeMetadataStatus(area);
  assert.equal(status.status, 'blocked');
  assert.ok(status.reasons.some(reason => reason.includes('årgång')));
  assert.equal('geometry' in area, false);
  assert.equal('statistics' in area, false);
});

test('Administrativa områden: internt medlemskaps-ID är ordningsoberoende, inte ett läns-ID', () => {
  const value = input(), a = parse(value);
  value.members.reverse();
  const b = parse(value);
  assert.equal(a.id, 'municipality-set:0184+0380');
  assert.deepEqual(a, b);
  assert.equal('identifier' in a, false);
});

test('Administrativa områden: kända syntetiska årgångar ger bara komplett deklarerad metadata', () => {
  assert.deepEqual(administrativeMetadataStatus(parse(completeMembers())), { status: 'metadata-complete' });
});

test('Administrativa områden: olika geometriårgångar spärrar gemensamt områdesval', () => {
  const value = completeMembers();
  value.members[1].geometryVintage = known('2024');
  assert.match(administrativeMetadataStatus(parse(value)).reasons.join(' '), /olika årgångar/);
});

test('Administrativa områden: olika källprodukter spärrar gemensamt områdesval', () => {
  const value = completeMembers();
  value.members[1].geometrySource.dataset = 'ANNAN SYNTETISK produkt';
  assert.match(administrativeMetadataStatus(parse(value)).reasons.join(' '), /olika källprodukter/);
});

test('Administrativa områden: hämtningstid används inte som geometriårgång', () => {
  const area = parse(input());
  assert.ok(area.members.every(m => m.geometrySource.retrievedAt.status === 'known' && m.geometryVintage.status === 'unknown'));
  assert.equal(administrativeMetadataStatus(area).status, 'blocked');
});

for (const members of [[], [member()], [member(), member()]]) {
  test(`Administrativa områden: avvisar tomt, ensamt eller dubblerat kommunurval (${members.length}/${new Set(members.map(m=>m.id)).size})`, () => {
    assert.throws(() => parse({ kind: 'municipality-set', members }), ValidationError);
  });
}

for (const change of [
  v => { v.members[0].selection.municipalityCode = '0001'; },
  v => { v.members[0].selection.municipalityCode = 380; },
  v => { v.members[0].name = 'Fel kommunnamn'; },
  v => { v.members[0].selection = { kind: 'drawn' }; },
]) {
  test(`Administrativa områden: skyddar befintlig kod-/namnidentitet (${change.toString()})`, () => {
    const value = input(); change(value);
    assert.throws(() => parse(value), ValidationError);
  });
}

test('Administrativa områden: Polygon-hål och MultiPolygon bevaras, utan dissolve', () => {
  const value = input();
  const hole = [[17.1, 59.1], [17.2, 59.1], [17.2, 59.2], [17.1, 59.1]];
  value.members[0].geometry.coordinates.push(hole);
  value.members[1].geometry = { type: 'MultiPolygon', coordinates: [geometry().coordinates, geometry().coordinates] };
  const area = parse(value);
  assert.deepEqual(area.members[1].geometry, value.members[0].geometry);
  assert.deepEqual(area.members[0].geometry, value.members[1].geometry);
  assert.equal('geometry' in area, false);
});

for (const invalid of [
  { type: 'Polygon', coordinates: [] },
  { type: 'Polygon', coordinates: [[[17, 59], [18, 59], [18, 60], [17, 60]]] },
  { type: 'Polygon', coordinates: [[[999, 59], [18, 59], [18, 60], [999, 59]]] },
]) {
  test(`Administrativa områden: avvisar strukturellt ogiltig geometri ${JSON.stringify(invalid)}`, () => {
    const value = input(); value.members[0].geometry = invalid;
    assert.throws(() => parse(value), ValidationError);
  });
}

test('Administrativa områden: okänt CRS och EPSG:3006 märks inte om till WGS84', () => {
  assert.throws(() => parseAdministrativeArea(input(), unknown()), ValidationError);
  assert.throws(() => parseAdministrativeArea(input(), { status: 'known', identifier: 'EPSG:3006', axisOrder: 'easting-northing' }), ValidationError);
});

test('Administrativa områden: saknad gränskälla behålls som spärr, inte påhittad metadata', () => {
  const value = completeMembers(); value.members[0].geometrySource = null;
  assert.match(administrativeMetadataStatus(parse(value)).reasons.join(' '), /gränskälla saknas/);
});

test('Administrativa områden: okänt käll-CRS spärrar även när inkommande webb-CRS är känt', () => {
  const value = completeMembers(); value.members[0].geometrySource.sourceCrs = unknown();
  assert.match(administrativeMetadataStatus(parse(value)).reasons.join(' '), /CRS/);
});

test('Län: saknad identifierare och årgång ger uttrycklig spärr', () => {
  const area = parse(county()), status = administrativeMetadataStatus(area);
  assert.equal(area.kind, 'county');
  assert.equal(area.identifier.status, 'unknown');
  assert.equal(area.geometryVintage.status, 'unknown');
  assert.equal(status.status, 'blocked');
  assert.match(status.reasons.join(' '), /identifierare/);
  assert.match(status.reasons.join(' '), /årgång/);
});

test('Län: fullständigt syntetiskt underlag har källidentifierare utan antaget kodformat', () => {
  const value = county();
  value.identifier = known({ value: 'TEST-LAN-A', sourceUrl: 'https://example.invalid/county-register' });
  value.geometryVintage = known('2025');
  const area = parse(value);
  assert.deepEqual(area.identifier, value.identifier);
  assert.deepEqual(administrativeMetadataStatus(area), { status: 'metadata-complete' });
});

test('Län: geometri och källa får saknas i spärrat utkast', () => {
  const value = county(); value.geometry = null; value.geometrySource = null;
  const status = administrativeMetadataStatus(parse(value));
  assert.equal(status.status, 'blocked');
  assert.match(status.reasons.join(' '), /gränsgeometri saknas/);
  assert.match(status.reasons.join(' '), /gränskälla saknas/);
});

test('Län: källidentifierare kräver icke-tomt värde och spårbar källadress', () => {
  const value = county(); value.identifier = known({ value: 'TEST-LAN-A', sourceUrl: 'javascript:alert(1)' });
  assert.throws(() => parse(value), ValidationError);
  value.identifier = known({ value: '', sourceUrl: 'https://example.invalid/register' });
  assert.throws(() => parse(value), ValidationError);
});

test('Län och organisation: samma namn eller ID innebär inte samma entitet', () => {
  const value = { kind: 'regional-organization', name: 'SYNTETISKT namn',
    identifier: known({ value: 'TEST-ID', sourceUrl: 'https://example.invalid/organizations' }) };
  const organization = parseRegionalOrganization(value);
  assert.equal(organization.kind, 'regional-organization');
  assert.throws(() => parse(organization), ValidationError);
  assert.throws(() => parseRegionalOrganization({ ...value, geometry: geometry() }), ValidationError);
  assert.throws(() => parseRegionalOrganization(county()), ValidationError);
});

test('Administrativa områden: ingen sammanslagen geometri eller P4-statistik accepteras', () => {
  assert.throws(() => parse({ ...input(), geometry: geometry() }), ValidationError);
  assert.throws(() => parse({ ...input(), statistics: { population: 100 } }), ValidationError);
  assert.throws(() => parse({ ...county(), statistics: { density: 1 } }), ValidationError);
});

test('Administrativa områden: utdata delar inte muterbara medlemsgeometrier eller metadata', () => {
  const value = input(), area = parse(value), snapshot = structuredClone(area);
  value.members[0].geometry.coordinates[0][0][0] = 0;
  value.members[0].geometrySource.attribution.value.push('Ändrad');
  assert.deepEqual(area, snapshot);
});

test('Administrativa områden: befintligt kommunval återanvänds utan ändrat state eller uppgraderad årgång', async () => {
  const selection = createAreaSelection({
    lookup: async () => { throw new Error('Inget punktuppslag ska göras'); },
    boundary: async code => parseMunicipalityBoundary({ type: 'Feature',
      properties: { kommunkod: code, kommunnamn: municipalityDirectory.find(m=>m.code===code).name, lanskod: '03' },
      attribution: ['SYNTETISK testgeometri'], geometry: geometry() }, code),
  });
  await selection.selectMunicipality('0380');
  const current = selection.getState(), snapshot = structuredClone(current);
  const area = parse({ kind: 'municipality-set', members: [current.area, member('0184')] });
  assert.deepEqual(selection.getState(), snapshot);
  assert.equal(administrativeMetadataStatus(area).status, 'blocked');
  assert.equal(area.members[1].geometryVintage.status, 'unknown');
});
