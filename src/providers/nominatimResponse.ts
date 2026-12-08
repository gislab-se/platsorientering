import type { Place, PlaceResults, Wgs84PlacePoint } from '../domain/place';
import { ValidationError } from '../domain/validation.ts';

const settlementTypes = new Set(['city', 'town', 'village', 'hamlet', 'isolated_dwelling']);

function object(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ValidationError(path, 'förväntade ett objekt');
  }
  const result = value as Record<string, unknown>;
  if (Object.hasOwn(result, 'crs')) {
    throw new ValidationError(path, 'alternativt eller okänt CRS får inte märkas om till WGS84');
  }
  return result;
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(path, 'förväntade en icke-tom sträng');
  }
  return value.trim();
}

function optionalText(value: unknown, path: string): string | null {
  return value === undefined || value === null ? null : text(value, path);
}

function point(value: unknown, path: string): Wgs84PlacePoint {
  const geometry = object(value, path);
  const coordinates = geometry.coordinates;
  if (geometry.type !== 'Point' || !Array.isArray(coordinates)
    || (coordinates.length !== 2 && coordinates.length !== 3)
    || !Array.from(coordinates).every(n => typeof n === 'number' && Number.isFinite(n))
    || coordinates[0] < -180 || coordinates[0] > 180
    || coordinates[1] < -90 || coordinates[1] > 90) {
    throw new ValidationError(path, 'förväntade en giltig GeoJSON-punkt i longitud–latitud');
  }
  // Endast adapter för det dokumenterade RFC 7946-svaret. Ingen CRS-gissning från talvärden.
  // Eventuell höjd behövs inte för webbpunktens två koordinater.
  const normalized: Pick<Wgs84PlacePoint, 'type' | 'coordinates'> = {
    type: 'Point', coordinates: [coordinates[0], coordinates[1]],
  };
  return normalized as Wgs84PlacePoint;
}

function osmId(value: unknown, path: string): string {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) return value;
  throw new ValidationError(path, 'förväntade ett exakt positivt OSM-ID');
}

// Ren omvandling av Nominatims dokumenterade format=geojson, aldrig av kart-api-rådata.
// Inga nätverksanrop, ingen sorteringsbaserad identitet och ingen automatisk platsselektion.
export function parseNominatimPlaces(value: unknown): PlaceResults {
  const response = object(value, 'nominatim');
  if (response.type !== 'FeatureCollection' || !Array.isArray(response.features)) {
    throw new ValidationError('nominatim', 'förväntade en GeoJSON FeatureCollection');
  }
  const attribution = text(response.licence, 'nominatim.licence');
  const places: Place[] = [];
  for (const [index, value] of response.features.entries()) {
    const path = `nominatim.features[${index}]`;
    const feature = object(value, path);
    if (feature.type !== 'Feature') throw new ValidationError(path, 'förväntade Feature');
    const properties = object(feature.properties, `${path}.properties`);
    const category = text(properties.category, `${path}.properties.category`);
    const type = text(properties.type, `${path}.properties.type`);
    // Tätorter kan representeras av administrativa gränser. Gator/POI/stadsdelar ingår inte.
    const settlementType = category === 'place' && settlementTypes.has(type) ? type
      : category === 'boundary' && type === 'administrative'
        && typeof properties.addresstype === 'string' && settlementTypes.has(properties.addresstype)
        ? properties.addresstype : null;
    if (settlementType === null) continue;
    const osmType = properties.osm_type;
    if (osmType !== 'node' && osmType !== 'way' && osmType !== 'relation') {
      throw new ValidationError(`${path}.properties.osm_type`, 'förväntade node, way eller relation');
    }
    const id = osmId(properties.osm_id, `${path}.properties.osm_id`);
    const address = properties.address === undefined || properties.address === null ? {}
      : object(properties.address, `${path}.properties.address`);
    places.push({
      name: text(properties.name, `${path}.properties.name`),
      type: settlementType,
      context: text(properties.display_name, `${path}.properties.display_name`),
      // OSM county är län i det observerade svenska svaret, inte SCB-kommunkod.
      municipality: optionalText(address.municipality, `${path}.properties.address.municipality`),
      county: optionalText(address.county, `${path}.properties.address.county`),
      position: point(feature.geometry, `${path}.geometry`),
      source: { provider: 'osm', objectId: `${osmType}/${id}`,
        url: `https://www.openstreetmap.org/${osmType}/${id}` },
    });
  }
  return {
    places,
    attribution: [attribution],
    licenseUrl: 'https://www.openstreetmap.org/copyright',
    completeness: { status: 'unknown', scope: 'De returnerade sökträffarna efter bebyggelseurval',
      reason: 'Nominatim returnerar ett begränsat urval. Källobjekt och positioner är inte oberoende lägesverifierade.' },
  };
}
