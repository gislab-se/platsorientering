import { parseDrawnPolygon } from '../domain/drawnPolygon.ts';
import type { Wgs84AreaGeometry } from '../domain/contracts.ts';

export type DrawnAreaSnapshot = Wgs84AreaGeometry | null;
const copy = (geometry: DrawnAreaSnapshot): DrawnAreaSnapshot => geometry === null ? null : parseDrawnPolygon(geometry);

/** Endast bekräftad egen geometri, aldrig kommuner, statistik eller Leaflet-lager. */
export function createDrawnAreaHistory(initial: DrawnAreaSnapshot = null) {
  let entries: DrawnAreaSnapshot[] = [copy(initial)];
  let cursor = 0;
  const canUndo = () => cursor > 0;
  const canRedo = () => cursor < entries.length - 1;

  function record(geometry: DrawnAreaSnapshot) {
    const snapshot = copy(geometry);
    if (JSON.stringify(snapshot) === JSON.stringify(entries[cursor])) return;
    entries = [...entries.slice(0, cursor + 1), snapshot];
    cursor++;
  }

  function restore(direction: -1 | 1, apply: (geometry: DrawnAreaSnapshot) => boolean) {
    if (direction === -1 ? !canUndo() : !canRedo()) return false;
    const next = cursor + direction;
    // Misslyckad tillämpning får varken flytta markören eller mutera sparad geometri.
    if (!apply(copy(entries[next]))) return false;
    cursor = next;
    return true;
  }

  return { record, canUndo, canRedo,
    undo: (apply: (geometry: DrawnAreaSnapshot) => boolean) => restore(-1, apply),
    redo: (apply: (geometry: DrawnAreaSnapshot) => boolean) => restore(1, apply),
  };
}
