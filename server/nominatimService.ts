import type { PlaceResults, PlaceSearchProvider } from '../src/domain/place.ts';
import { parseNominatimPlaces } from '../src/providers/nominatimResponse.ts';

export interface RequestPolicy {
  nextStartAt: number;
  blockedUntil: number;
  rateLimitVersion: number;
}

export interface CachedPlaces {
  expiresAt: number;
  result: PlaceResults;
}

// Hostingadapter krävs: låset är gemensamt för hela appen, inte per process/browser.
// Policy sparas varaktigt före transportstart. Saknat/felande lager stoppar anrop.
export interface NominatimStore {
  readCache(key: string): Promise<CachedPlaces | null>;
  writeCache(key: string, entry: CachedPlaces, maxEntries: number): Promise<void>;
  readPolicy(): Promise<RequestPolicy>;
  writePolicy(policy: RequestPolicy): Promise<void>;
  // FIFO, global kögräns, avbokning och exklusivitet under HELA work-callbacken.
  // Låsåterhämtning efter krasch får inte hoppa över sparad policy/reservation.
  withLock<T>(work: () => Promise<T>, signal: AbortSignal, maxQueued: number): Promise<T>;
}

export interface NominatimTransport {
  // Endast en framtida serveradapter får implementera HTTP. Ingen standard-fetch finns.
  // Fast svensk GeoJSON-sökning; inga klientstyrda upstream-URL:er eller API-parametrar.
  search(query: string, signal: AbortSignal): Promise<{
    status: number;
    retryAfter: string | null;
    body?: unknown;
  }>;
}

export interface ServiceClock {
  now(): number;
  wait(milliseconds: number, signal: AbortSignal): Promise<void>;
}

export class NominatimServiceError extends Error {
  constructor(
    readonly kind: 'invalid-query' | 'busy' | 'rate-limit' | 'upstream' | 'coordination' | 'timeout',
    message: string,
    readonly retryAt: number | null = null,
  ) {
    super(message);
    this.name = 'NominatimServiceError';
  }
}

const abortError = () => new DOMException('Sökningen avbröts.', 'AbortError');
function checkAbort(signal: AbortSignal) {
  if (signal.aborted) throw abortError();
}

export const serviceClock: ServiceClock = {
  now: () => Date.now(),
  wait(milliseconds, signal) {
    return new Promise((resolve, reject) => {
      if (signal.aborted) { reject(abortError()); return; }
      const abort = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); reject(abortError()); };
      const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, milliseconds);
      signal.addEventListener('abort', abort, { once: true });
    });
  },
};

// Retry-After kan vara hela sekunder eller HTTP-datum; ogiltig tid blir ingen gissad spärr.
function retryDeadline(value: string | null, now: number): number | null {
  if (value === null) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    const deadline = now + Number(trimmed) * 1000;
    return Number.isSafeInteger(deadline) ? deadline : null;
  }
  if (!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(trimmed)) return null;
  const deadline = Date.parse(trimmed);
  return Number.isFinite(deadline) && new Date(deadline).toUTCString() === trimmed ? deadline : null;
}

function validPolicy(value: RequestPolicy): RequestPolicy {
  if (!value || !Number.isSafeInteger(value.nextStartAt) || value.nextStartAt < 0
    || !Number.isSafeInteger(value.blockedUntil) || value.blockedUntil < 0
    || !Number.isSafeInteger(value.rateLimitVersion) || value.rateLimitVersion < 0) {
    throw new NominatimServiceError('coordination', 'Sökningen pausas eftersom anropsskyddet inte kan verifieras.');
  }
  return { ...value };
}

interface SharedSearch {
  controller: AbortController;
  promise: Promise<PlaceResults>;
  consumers: number;
}

export function createNominatimService({ store, transport, clock = serviceClock, requestTimeoutMs = 10_000 }: {
  store: NominatimStore;
  transport: NominatimTransport;
  clock?: ServiceClock;
  requestTimeoutMs?: number;
}): PlaceSearchProvider {
  if (!store || !transport || !Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1 || requestTimeoutMs > 30_000) {
    throw new NominatimServiceError('coordination', 'Transport, gemensamt lager och giltig timeout måste anges.');
  }
  const interval = 1100;
  const shared = new Map<string, SharedSearch>();
  const cached = async (key: string): Promise<PlaceResults | null> => {
    const entry = await store.readCache(key);
    return entry && entry.expiresAt > clock.now() ? structuredClone(entry.result) : null;
  };

  async function execute(query: string, key: string, signal: AbortSignal, version: number): Promise<PlaceResults> {
    return store.withLock(async () => {
      checkAbort(signal);
      // Även andra processers identiska frågor återanvänder nu samma lagrade svar.
      const hit = await cached(key);
      if (hit) return hit;
      const policy = validPolicy(await store.readPolicy());
      if (policy.rateLimitVersion !== version || policy.blockedUntil > clock.now()) {
        throw new NominatimServiceError('rate-limit', 'Platsökningen är tillfälligt begränsad. Försök igen manuellt senare.',
          policy.blockedUntil > clock.now() ? policy.blockedUntil : null);
      }
      while (policy.nextStartAt > clock.now()) {
        await clock.wait(policy.nextStartAt - clock.now(), signal);
        checkAbort(signal);
      }
      checkAbort(signal);
      // Konservativ kraschreservation: ett nytt arbete efter omstart väntar även timeouten.
      const requestDeadline = clock.now() + requestTimeoutMs;
      policy.nextStartAt = requestDeadline + interval;
      await store.writePolicy({ ...policy });
      checkAbort(signal);
      const remaining = requestDeadline - clock.now();
      if (remaining <= 0) throw new NominatimServiceError('coordination', 'Lagringen tog för lång tid. Ingen API-förfrågan skickades.');
      const controller = new AbortController();
      const abort = () => controller.abort();
      signal.addEventListener('abort', abort, { once: true });
      const timer = setTimeout(() => controller.abort(), remaining);
      let rejectAbort: (() => void) | undefined;
      const interrupted = new Promise<never>((_, reject) => {
        rejectAbort = () => reject(signal.aborted ? abortError()
          : new NominatimServiceError('timeout', 'Platsökningen tog för lång tid. Försök igen manuellt.'));
        controller.signal.addEventListener('abort', rejectAbort, { once: true });
      });
      try {
        const response = await Promise.race([transport.search(query, controller.signal), interrupted]);
        if (response.status === 429) {
          const until = retryDeadline(response.retryAfter, clock.now());
          policy.blockedUntil = Math.max(policy.blockedUntil, until ?? 0);
          policy.rateLimitVersion++;
          await store.writePolicy({ ...policy });
          throw new NominatimServiceError('rate-limit', 'Platsökningen är tillfälligt begränsad. Försök igen manuellt senare.',
            until !== null && until > clock.now() ? until : null);
        }
        checkAbort(signal);
        if (response.status !== 200) {
          throw new NominatimServiceError('upstream', `Platsökningen kunde inte hämtas (HTTP ${response.status}).`);
        }
        const result = parseNominatimPlaces(response.body);
        checkAbort(signal);
        await store.writeCache(key, {
          result: structuredClone(result),
          expiresAt: clock.now() + (result.places.length ? 86_400_000 : 300_000),
        }, 500);
        return result;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
        if (rejectAbort) controller.signal.removeEventListener('abort', rejectAbort);
        // Vänta konservativt 1,1 s efter avslut, även vid fel/avbrott. Ingen retry-timer.
        policy.nextStartAt = clock.now() + interval;
        await store.writePolicy({ ...policy });
      }
    }, signal, 20);
  }

  async function search(input: { query: string }, signal: AbortSignal): Promise<PlaceResults> {
    checkAbort(signal);
    if (typeof input.query !== 'string' || !input.query.trim() || input.query.length > 200) {
      throw new NominatimServiceError('invalid-query', 'Ange ett ortnamn med högst 200 tecken.');
    }
    const query = input.query.normalize('NFC').trim().replace(/\s+/g, ' ');
    const key = `nominatim-geojson-se-sv-10-settlements-v1:${query.toLocaleLowerCase('sv')}`;
    const hit = await cached(key);
    checkAbort(signal);
    if (hit) return hit;
    let task = shared.get(key);
    if (!task) {
      const version = validPolicy(await store.readPolicy()).rateLimitVersion;
      checkAbort(signal);
      // readPolicy kan ha släppt fram en annan beställare under await.
      task = shared.get(key);
      if (!task) {
        const controller = new AbortController();
        const created: SharedSearch = { controller, consumers: 0,
          promise: execute(query, key, controller.signal, version).finally(() => {
            if (shared.get(key) === created) shared.delete(key);
          }),
        };
        task = created;
        shared.set(key, created);
      }
    }
    const current = task;
    current.consumers++;
    return new Promise((resolve, reject) => {
      let finished = false;
      const finish = () => {
        if (finished) return false;
        finished = true;
        signal.removeEventListener('abort', abort);
        current.consumers--;
        return true;
      };
      const abort = () => {
        if (!finish()) return;
        if (current.consumers === 0) {
          if (shared.get(key) === current) shared.delete(key);
          current.controller.abort();
        }
        reject(abortError());
      };
      signal.addEventListener('abort', abort, { once: true });
      current.promise.then(result => { if (finish()) resolve(structuredClone(result)); },
        error => { if (finish()) reject(error); });
      if (signal.aborted) abort();
    });
  }
  return { search };
}
