import type { Place, PlaceResults } from '../domain/place';

export interface PlaceSelectionState {
  results: PlaceResults | null;
  selected: Place | null;
  revision: number;
}

export const placeKey = (source: Pick<Place['source'], 'provider' | 'objectId'>) =>
  JSON.stringify([source.provider, source.objectId]);

// Egen valkanal. Importerar varken områdesval, statistik, Leaflet eller polygonhistorik.
export function createPlaceSelection() {
  let state: PlaceSelectionState = { results: null, selected: null, revision: 0 };
  const listeners = new Set<(state: PlaceSelectionState) => void>();
  const snapshot = () => structuredClone(state);
  const publish = () => { for (const listener of listeners) listener(snapshot()); };
  return {
    getState: snapshot,
    showResults(results: PlaceResults) {
      const copy = structuredClone(results);
      const previousKey = state.selected ? placeKey(state.selected.source) : null;
      state = { results: copy, revision: state.revision + 1,
        selected: copy.places.find(place => placeKey(place.source) === previousKey) ?? null };
      publish();
    },
    select(source: Pick<Place['source'], 'provider' | 'objectId'>): boolean {
      const place = state.results?.places.find(place => placeKey(place.source) === placeKey(source));
      if (!place) return false;
      if (state.selected && placeKey(state.selected.source) === placeKey(place.source)) return true;
      state = { ...state, selected: place };
      publish();
      return true;
    },
    subscribe(listener: (state: PlaceSelectionState) => void) {
      listeners.add(listener);
      listener(snapshot());
      return () => { listeners.delete(listener); };
    },
  };
}
