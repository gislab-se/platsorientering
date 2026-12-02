import type { GeoJSON } from 'leaflet';
import type { AreaOfInterest } from '../domain/contracts.ts';
import type { AreaSelectionState } from '../state/areaSelection.ts';

export interface AreaLegendState {
  municipality: { name: string; role: 'selected' | 'reference' } | null;
  hasDrawnArea: boolean;
}

/** Kartvisning enbart: kommunreferensen är aldrig ett andra aktivt områdesval. */
export function createAreaLayers(createLayer: (area: AreaOfInterest) => GeoJSON) {
  let municipality: GeoJSON | undefined;
  let drawn: GeoJSON | undefined;
  let municipalityInfo: AreaLegendState['municipality'] = null;

  function clear() {
    drawn?.remove();
    municipality?.remove();
    drawn = undefined;
    municipality = undefined;
    municipalityInfo = null;
  }

  function update(state: AreaSelectionState, options: { keepMunicipalityReference?: boolean } = {}): GeoJSON | undefined {
    if (state.status !== 'ready') {
      if (state.status === 'idle' && options.keepMunicipalityReference && drawn) {
        drawn.remove();
        drawn = undefined;
        return;
      }
      clear();
      return;
    }
    if (state.area.selection.kind === 'municipality') {
      clear();
      municipality = createLayer(state.area);
      municipalityInfo = { name: state.area.name, role: 'selected' };
      return municipality;
    }
    drawn?.remove();
    // Behåll samma kommungeometri och attribution, men bara som kontur.
    municipality?.setStyle({ fill: false });
    municipality?.bringToBack();
    if (municipalityInfo) municipalityInfo = { ...municipalityInfo, role: 'reference' };
    drawn = createLayer(state.area);
    return drawn;
  }

  return {
    update,
    getLegendState: (): AreaLegendState => ({
      municipality: municipality && municipalityInfo ? { ...municipalityInfo } : null,
      hasDrawnArea: Boolean(drawn),
    }),
  };
}
