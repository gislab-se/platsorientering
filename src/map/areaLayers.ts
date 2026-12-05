import type { GeoJSON } from 'leaflet';
import type { AreaOfInterest } from '../domain/contracts.ts';
import type { AreaSelectionState } from '../state/areaSelection.ts';

export interface AreaLegendState {
  municipality: { name: string; role: 'selected' | 'reference' } | null;
  hasDrawnArea: boolean;
}

/** Oberoende kartlager. Kommunbyte rör aldrig det bekräftade blå lagret. */
export function createAreaLayers(createLayer: (area: AreaOfInterest) => GeoJSON) {
  let municipality: GeoJSON | undefined;
  let municipalityArea: AreaOfInterest | undefined;
  let drawn: GeoJSON | undefined;
  let drawnArea: AreaOfInterest | null = null;

  function styleMunicipality() {
    municipality?.setStyle({ fill: !drawn });
    if (drawn) municipality?.bringToBack();
  }

  function updateMunicipality(state: AreaSelectionState): GeoJSON | undefined {
    const area = state.status === 'ready' ? state.area : undefined;
    if (area === municipalityArea) return municipality;
    municipality?.remove();
    municipalityArea = area;
    municipality = area ? createLayer(area) : undefined;
    styleMunicipality();
    return municipality;
  }

  function updateDrawnArea(area: AreaOfInterest | null): GeoJSON | undefined {
    if (area === drawnArea) return drawn;
    drawn?.remove();
    drawnArea = area;
    drawn = area ? createLayer(area) : undefined;
    styleMunicipality();
    return drawn;
  }

  return {
    updateMunicipality, updateDrawnArea,
    getLegendState: (): AreaLegendState => ({
      municipality: municipality && municipalityArea
        ? { name: municipalityArea.name, role: drawn ? 'reference' : 'selected' } : null,
      hasDrawnArea: Boolean(drawn),
    }),
  };
}
