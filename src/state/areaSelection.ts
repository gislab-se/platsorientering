import type { AreaOfInterest, SourceCrs } from '../domain/contracts.ts';
import { parseWgs84AreaGeometry } from '../domain/validation.ts';
import { lookupMunicipality } from '../providers/municipalityLookup.ts';
import { fetchMunicipalityBoundary } from '../providers/municipalityBoundary.ts';
import { createMunicipalityBoundaryClient } from '../providers/municipalityBoundaryClient.ts';

export type MunicipalitySelection = string | { lat: number; lon: number };
export type AreaSelectionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; area: AreaOfInterest; pendingMunicipality?: true; selectionError?: string }
  | { status: 'empty'; message: string }
  | { status: 'error'; message: string };

interface Providers {
  lookup: typeof lookupMunicipality;
  boundary: typeof fetchMunicipalityBoundary;
}

/** Oberoende bekräftade val för kommun/P4 respektive eget område, utan DOM/Leaflet. */
export function createAreaSelection(providers: Providers = {
  lookup: lookupMunicipality, boundary: fetchMunicipalityBoundary,
}) {
  let state: AreaSelectionState = { status: 'idle' };
  let drawnArea: AreaOfInterest | null = null;
  const drawnListeners = new Set<(area: AreaOfInterest | null) => void>();
  const publishDrawn = (area: AreaOfInterest | null) => {
    drawnArea = area;
    for (const listener of drawnListeners) listener(area);
  };
  let requestId = 0;
  let controller: AbortController | undefined;
  const boundaries = createMunicipalityBoundaryClient(providers.boundary);
  let pendingSelection: { code: string | null; promise: Promise<void> } | undefined;
  const listeners = new Set<(state: AreaSelectionState) => void>();
  const publish = (next: AreaSelectionState) => {
    state = next;
    for (const listener of listeners) listener(state);
  };

  function cancelPendingSelection() {
    requestId++;
    controller?.abort();
    controller = undefined;
    pendingSelection = undefined;
  }

  // Anroparen måste belägga geometrins CRS. Ingen geocode-koordinat används här.
  // Grundläggande strukturkontroll, inte fullständig topologisk validering.
  function selectDrawnArea(geometry: unknown, geometryCrs: SourceCrs):
    { ok: true } | { ok: false; message: string } {
    let validated: AreaOfInterest['geometry'];
    try {
      validated = parseWgs84AreaGeometry(geometry, geometryCrs);
    } catch (error) {
      return { ok: false, message: `Det ritade området kunde inte väljas: ${
        error instanceof Error ? error.message : 'Ogiltig geometri.'}` };
    }
    publishDrawn({
      // Ett enda aktivt eget område; detta är inte ett externt plats-ID.
      id: 'drawn:active', name: 'Eget område', selection: { kind: 'drawn' },
      geometry: validated,
      geometryVintage: { status: 'unknown', reason: 'Användarritad geometri utan officiell årgång.' },
      geometrySource: null,
    });
    return { ok: true };
  }

  // Rensar enbart kommunkanalen; eget område har separat clearDrawnArea().
  function clear() {
    cancelPendingSelection();
    publish({ status: 'idle' });
  }

  function selectMunicipality(selection: MunicipalitySelection): Promise<void> {
    if (typeof selection === 'string' && pendingSelection?.code === selection) return pendingSelection.promise;
    const promise = runMunicipalitySelection(selection);
    const entry = { code: typeof selection === 'string' ? selection : null, promise };
    pendingSelection = entry;
    const finished = () => { if (pendingSelection === entry) pendingSelection = undefined; };
    void promise.then(finished, finished);
    return promise;
  }

  async function runMunicipalitySelection(selection: MunicipalitySelection) {
    cancelPendingSelection();
    const currentRequest = requestId;
    controller = new AbortController();
    const { signal } = controller;
    const previousMunicipality = state.status === 'ready' ? state.area : undefined;
    publish(previousMunicipality ? { status: 'ready', area: previousMunicipality, pendingMunicipality: true } : { status: 'loading' });
    const failed = (message: string, status: 'empty' | 'error' = 'error') => publish(previousMunicipality
      ? { status: 'ready', area: previousMunicipality, selectionError: message } : { status, message });
    try {
      let code: string;
      let lookupAttribution: readonly string[] = [];
      if (typeof selection === 'string') {
        code = selection;
      } else {
        const result = await providers.lookup(selection,
          (input, init) => fetch(input, { ...init, signal }));
        if (currentRequest !== requestId) return;
        if (result.status === 'empty') {
          failed('Ingen kommun hittades vid den punkten. Klicka inom Sverige.', 'empty');
          return;
        }
        if (result.status === 'error') throw new Error(result.error.message);
        if (result.status !== 'ready') throw new Error('Kommunuppslaget gav inget färdigt svar.');
        code = result.data.kommunkod;
        lookupAttribution = result.data.attribution;
      }
      if (pendingSelection && currentRequest === requestId) pendingSelection.code = code;
      const { data: result, retrievedAt } = await boundaries.get(code, signal);
      if (currentRequest !== requestId) return;
      const area: AreaOfInterest = {
        id: `municipality:${result.municipality.kommunkod}`,
        name: result.municipality.kommunnamn,
        selection: { kind: 'municipality', municipalityCode: result.municipality.kommunkod },
        geometry: result.geometry,
        geometryVintage: { status: 'unknown', reason: 'kart-api anger ingen bekräftad gränsårgång.' },
        geometrySource: {
          provider: 'kart-api', dataset: 'Kommungräns för visning',
          sourceUrl: `https://api.kart-api.se/v1/kommun/${code}`,
          license: { status: 'unknown', reason: 'Ingen namngiven licens bekräftad; leverantörens visningsvillkor gäller.' },
          attribution: { status: 'known', value: [...new Set([...lookupAttribution, ...result.municipality.attribution])] },
          referenceTime: { status: 'unknown', reason: 'Kommungränsens referenstid är inte bekräftad.' },
          retrievedAt: { status: 'known', value: retrievedAt },
          // Gäller polygonendpointen, inte lookup-koordinaternas obekräftade CRS.
          sourceCrs: { status: 'known', identifier: 'EPSG:4326', axisOrder: 'longitude-latitude' },
          geographicCoverage: { status: 'known', value: {
            description: `Visningsgräns för ${result.municipality.kommunnamn} (${code})`,
            limitations: ['Förenklad för visning; används inte för analys.', 'Gränsårgång och geografisk årgångsmatchning är inte bekräftade.'],
          } },
        },
      };
      publish({ status: 'ready', area });
    } catch (error) {
      if (currentRequest !== requestId) return;
      failed(error instanceof Error ? error.message : 'Kommunen kunde inte hämtas. Försök igen.');
    }
  }

  return {
    getState: () => state,
    selectMunicipality, selectDrawnArea, clear,
    getDrawnArea: () => drawnArea,
    clearDrawnArea: () => publishDrawn(null),
    subscribeDrawnArea(listener: (area: AreaOfInterest | null) => void) {
      drawnListeners.add(listener);
      listener(drawnArea);
      return () => { drawnListeners.delete(listener); };
    },
    subscribe(listener: (state: AreaSelectionState) => void) {
      listeners.add(listener);
      listener(state);
      return () => { listeners.delete(listener); };
    },
  };
}
