import type { Position, Wgs84AreaGeometry } from './contracts.ts';
import { parseWgs84AreaGeometry, ValidationError } from './validation.ts';

// Leaflets toGeoJSON ger WGS84 i longitud–latitud-ordning. Inga geocode-värden används.
export const drawnGeometryCrs = {
  status: 'known', identifier: 'EPSG:4326', axisOrder: 'longitude-latitude',
} as const;

function invalid(message: string): never {
  throw new ValidationError('Ritat område', message);
}

// Orientering och segmentkontakt, inte beräkning av geografisk area.
function orientation(a: Position, b: Position, c: Position): number {
  const left = (b[0] - a[0]) * (c[1] - a[1]);
  const right = (b[1] - a[1]) * (c[0] - a[0]);
  const cross = left - right;
  const tolerance = Number.EPSILON * 32 * (Math.abs(left) + Math.abs(right));
  return Math.abs(cross) <= tolerance ? 0 : Math.sign(cross);
}

function onSegment(a: Position, b: Position, p: Position): boolean {
  return orientation(a, b, p) === 0
    && p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0])
    && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1]);
}

function intersects(a: Position, b: Position, c: Position, d: Position): boolean {
  const abC = orientation(a, b, c), abD = orientation(a, b, d);
  const cdA = orientation(c, d, a), cdB = orientation(c, d, b);
  return (abC * abD < 0 && cdA * cdB < 0)
    || onSegment(a, b, c) || onSegment(a, b, d)
    || onSegment(c, d, a) || onSegment(c, d, b);
}

/** För det första ritsteget: en enkel Polygon utan hål, inte generell GIS-topologi. */
export function parseDrawnPolygon(value: unknown): Wgs84AreaGeometry {
  const geometry = parseWgs84AreaGeometry(value, drawnGeometryCrs);
  if (geometry.type !== 'Polygon' || geometry.coordinates.length !== 1) {
    return invalid('Rita en polygon utan hål eller separata delar.');
  }
  const vertices = geometry.coordinates[0].slice(0, -1);
  if (new Set(vertices.map(([x, y]) => `${x},${y}`)).size !== vertices.length) {
    return invalid('Hörnen får inte upprepas. Rita om polygonen.');
  }
  if (!vertices.some(point => orientation(vertices[0], vertices[1], point) !== 0)) {
    return invalid('Hörnen ligger på en rak linje. Rita ett område med bredd och höjd.');
  }
  const n = vertices.length;
  for (let i = 0; i < n; i++) {
    const previous = vertices[(i + n - 1) % n], current = vertices[i], next = vertices[(i + 1) % n];
    if (orientation(previous, current, next) === 0
      && (current[0] - previous[0]) * (next[0] - current[0])
        + (current[1] - previous[1]) * (next[1] - current[1]) < 0) {
      return invalid('Polygonens kanter överlappar varandra. Rita om polygonen.');
    }
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (intersects(current, next, vertices[j], vertices[(j + 1) % n])) {
        return invalid('Polygonen korsar eller berör sig själv. Rita om polygonen.');
      }
    }
  }
  return geometry;
}
