import { BoundaryRateLimitError, fetchMunicipalityBoundary, parseMunicipalityBoundary } from './municipalityBoundary.ts';

type Boundary = Awaited<ReturnType<typeof fetchMunicipalityBoundary>>;
interface Snapshot { data: Boundary; retrievedAt: string }
interface Pending { controller: AbortController; users: number; promise: Promise<Snapshot> }

/** Sidans gränsklient. Inga timers, automatiska retries, SCB-anrop eller beständig lagring. */
export function createMunicipalityBoundaryClient(load = fetchMunicipalityBoundary, now = Date.now) {
  const cache = new Map<string, Snapshot>();
  const pending = new Map<string, Pending>();
  let retryAt = 0;

  function start(code: string): Pending {
    const controller = new AbortController();
    const request: Pending = { controller, users: 0, promise: undefined! };
    pending.set(code, request);
    request.promise = (async () => {
      try {
        const result = await load(code, controller.signal);
        controller.signal.throwIfAborted();
        const data = parseMunicipalityBoundary({ type: 'Feature', properties: result.municipality,
          attribution: result.municipality.attribution, geometry: result.geometry }, code);
        const snapshot = { data, retrievedAt: new Date(now()).toISOString() };
        cache.set(code, snapshot);
        return snapshot;
      } catch (error) {
        if (!controller.signal.aborted && error instanceof BoundaryRateLimitError && error.retryAt !== null) {
          retryAt = Math.max(retryAt, error.retryAt);
        }
        throw error;
      } finally {
        if (pending.get(code) === request) pending.delete(code);
      }
    })();
    return request;
  }

  async function get(code: string, signal: AbortSignal): Promise<Snapshot> {
    signal.throwIfAborted();
    if (!/^\d{4}$/.test(code)) throw new Error('Ange en fyrsiffrig kommunkod.');
    const saved = cache.get(code);
    if (saved) return structuredClone(saved);
    let request = pending.get(code);
    if (!request) {
      if (now() < retryAt) throw new BoundaryRateLimitError(retryAt);
      request = start(code);
    }
    const shared = request;
    shared.users++;
    return new Promise<Snapshot>((resolve, reject) => {
      let done = false;
      const cleanup = () => { done = true; shared.users--; signal.removeEventListener('abort', abort); };
      const abort = () => {
        if (done) return;
        cleanup();
        if (shared.users === 0 && pending.get(code) === shared) {
          pending.delete(code);
          shared.controller.abort();
        }
        reject(signal.reason);
      };
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
      shared.promise.then(snapshot => {
        if (done) return;
        cleanup();
        resolve(structuredClone(snapshot));
      }, error => {
        if (done) return;
        cleanup();
        reject(error);
      });
    });
  }
  return { get };
}
