import { parseMunicipalityLookupResponse, parseWgs84AreaGeometry } from '../domain/validation.ts';

/** Retry-After: heltalssekunder eller HTTP-datum (inklusive de två äldre datumformaten). */
export function parseBoundaryRetryAfter(value: string | null, now = Date.now()): number | null {
  if (value === null) return null;
  const text = value.trim();
  if (/^\d+$/.test(text)) {
    const seconds = Number(text), until = now + seconds * 1000;
    return Number.isSafeInteger(seconds) && until <= 8.64e15 ? until : null;
  }
  const patterns = [
    /^(\w{3}), (\d{2}) (\w{3}) (\d{4}) (\d{2}):(\d{2}):(\d{2}) GMT$/,
    /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\d{2})-(\w{3})-(\d{2}) (\d{2}):(\d{2}):(\d{2}) GMT$/,
  ];
  let match: string[] | null = patterns[0].exec(text) ?? patterns[1].exec(text);
  if (!match) {
    const old = /^(\w{3}) (\w{3}) {1,2}(\d{1,2}) (\d{2}):(\d{2}):(\d{2}) (\d{4})$/.exec(text);
    if (old) match = [old[0], old[1], old[3], old[2], old[7], old[4], old[5], old[6]];
  }
  if (!match) return null;
  const [, weekday, day, month, rawYear, hour, minute, second] = match;
  let year = Number(rawYear);
  if (rawYear.length === 2) {
    const currentYear = new Date(now).getUTCFullYear();
    year += Math.floor(currentYear / 100) * 100;
    if (year > currentYear + 50) year -= 100;
  }
  const monthIndex = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(month);
  if (monthIndex < 0 || year < 1601) return null;
  const date = new Date(Date.UTC(year, monthIndex, Number(day), Number(hour), Number(minute), Number(second)));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== monthIndex || date.getUTCDate() !== Number(day)
    || date.getUTCHours() !== Number(hour) || date.getUTCMinutes() !== Number(minute) || date.getUTCSeconds() !== Number(second)
    || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getUTCDay()] !== weekday.slice(0, 3)) return null;
  return Math.max(now, date.getTime());
}

export class BoundaryRateLimitError extends Error {
  readonly retryAt: number | null;
  constructor(retryAt: number | null) {
    super(retryAt === null
      ? 'För många anrop till kommungräns-API:t (HTTP 429). Vänta och försök igen senare. Inget nytt anrop görs automatiskt.'
      : `Kommungräns-API:t har tillfälligt begränsat anropen (HTTP 429). Försök igen tidigast ${new Date(retryAt).toLocaleString('sv-SE')}. Inget nytt anrop görs automatiskt.`);
    this.name = 'BoundaryRateLimitError';
    this.retryAt = retryAt;
  }
}

// KommunFeature.geometry beskrivs uttryckligen som WGS84 i leverantörens OpenAPI.
export function parseMunicipalityBoundary(value: unknown, expectedCode: string) {
  if (!value || typeof value !== 'object') throw new Error('Ogiltigt kommunsvar.');
  const feature = value as Record<string, unknown>;
  if (feature.type !== 'Feature' || !feature.properties || typeof feature.properties !== 'object') {
    throw new Error('Kommunens GeoJSON saknar egenskaper.');
  }
  const municipality = parseMunicipalityLookupResponse({
    ...feature.properties, attribution: feature.attribution,
  });
  if (municipality.kommunkod !== expectedCode) throw new Error('Svaret gäller en annan kommun.');
  const geometry = parseWgs84AreaGeometry(feature.geometry, {
    status: 'known', identifier: 'EPSG:4326', axisOrder: 'longitude-latitude',
  });
  return { municipality, geometry };
}

export async function fetchMunicipalityBoundary(code: string, signal: AbortSignal) {
  if (!/^\d{4}$/.test(code)) throw new Error('Ange en fyrsiffrig kommunkod.');
  signal.throwIfAborted();
  let response: Response;
  try {
    response = await fetch(`https://api.kart-api.se/v1/kommun/${code}`, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Kommungränsen kunde inte hämtas. Kontrollera internetanslutningen och försök igen.');
  }
  signal.throwIfAborted();
  if (response.status === 429) throw new BoundaryRateLimitError(parseBoundaryRetryAfter(response.headers.get('Retry-After')));
  if (response.status === 404) throw new Error('Ingen kommun hittades med den koden.');
  if (!response.ok) throw new Error(`Kommungränsen kunde inte hämtas (HTTP ${response.status}).`);
  let value: unknown;
  try {
    value = await response.json();
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof SyntaxError) {
      throw new Error('Svaret med kommungränsen kunde inte läsas. Försök igen senare.');
    }
    throw error;
  }
  signal.throwIfAborted();
  return parseMunicipalityBoundary(value, code);
}
