import type { Place, Wgs84PlacePoint } from '../domain/place';
import type { PlaceSelectionState } from '../state/placeSelection';
import { placeKey } from '../state/placeSelection.ts';

export interface PlaceMarker {
  setSelected(selected: boolean): void;
  setInteractive(interactive: boolean): void;
  remove(): void;
}

// Enbart platspunkter. Rör aldrig kommunlager, blå polygon eller områdeslegend.
export function createPlaceMarkers({ createMarker, onSelect, center }: {
  createMarker: (place: Place, click: () => void) => PlaceMarker;
  onSelect: (place: Place) => void;
  center: (position: Wgs84PlacePoint) => void;
}) {
  let revision = -1;
  let selectedKey: string | null = null;
  let blocked = false;
  const markers = new Map<string, PlaceMarker>();
  return {
    update(state: PlaceSelectionState) {
      if (revision !== state.revision) {
        markers.forEach(marker => marker.remove());
        markers.clear();
        for (const place of state.results?.places ?? []) {
          const key = placeKey(place.source);
          // Två identiska källreferenser ska inte bli två markörer för samma objekt.
          if (markers.has(key)) continue;
          const marker = createMarker(place, () => { if (!blocked) onSelect(place); });
          marker.setInteractive(!blocked);
          markers.set(key, marker);
        }
        revision = state.revision;
      }
      const nextKey = state.selected ? placeKey(state.selected.source) : null;
      markers.forEach((marker, key) => marker.setSelected(key === nextKey));
      if (nextKey && nextKey !== selectedKey && state.selected) center(state.selected.position);
      selectedKey = nextKey;
    },
    setBlocked(value: boolean) {
      blocked = value;
      markers.forEach(marker => marker.setInteractive(!value));
    },
    destroy() { markers.forEach(marker => marker.remove()); markers.clear(); },
  };
}
