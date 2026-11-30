import type { GeoJSON } from 'leaflet';
import type { AreaOfInterest } from '../domain/contracts.ts';
import type { AreaSelectionState } from '../state/areaSelection.ts';

/** Kartvisning enbart: kommunreferensen är aldrig ett andra aktivt områdesval. */
export function createAreaLayers(createLayer: (area: AreaOfInterest) => GeoJSON) {
  let municipality: GeoJSON | undefined;
  let drawn: GeoJSON | undefined;

  function clear() {
    drawn?.remove();
    municipality?.remove();
    drawn = undefined;
    municipality = undefined;
  }

  function update(state: AreaSelectionState): GeoJSON | undefined {
    if (state.status !== 'ready') {
      clear();
      return;
    }
    if (state.area.selection.kind === 'municipality') {
      clear();
      municipality = createLayer(state.area);
      return municipality;
    }
    drawn?.remove();
    // Behåll samma kommungeometri och attribution, men bara som kontur.
    municipality?.setStyle({ fill: false });
    municipality?.bringToBack();
    drawn = createLayer(state.area);
    return drawn;
  }

  return { update };
}
