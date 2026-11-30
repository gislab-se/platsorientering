import type { GeoJSON, LeafletMouseEvent, Map, Popup } from 'leaflet';

interface DrawnAreaPopupOptions {
  map: Map;
  layer: GeoJSON;
  popup: Popup;
  isDrawing: () => boolean;
  stopPropagation: (event: LeafletMouseEvent) => void;
  keyboardTarget?: Pick<Document, 'addEventListener' | 'removeEventListener'>;
}

/** Informationsvisning för ett bekräftat område; ändrar aldrig områdesval eller statistik. */
export function mountDrawnAreaPopup(options: DrawnAreaPopupOptions) {
  const { map, layer, popup, isDrawing, stopPropagation } = options;
  const keyboardTarget = options.keyboardTarget ?? document;
  let destroyed = false;

  function clicked(event: LeafletMouseEvent) {
    // Ritklick måste nå kartan/Geoman även ovanpå den tidigare polygonen.
    if (isDrawing()) return;
    stopPropagation(event);
    popup.setLatLng(event.latlng).openOn(map);
    const element = popup.getElement();
    element?.setAttribute('role', 'dialog');
    element?.setAttribute('aria-label', 'Eget område');
    element?.querySelector('.leaflet-popup-close-button')?.setAttribute('aria-label', 'Stäng information om eget område');
  }

  const close = () => { popup.remove(); };
  function escape(event: Event) {
    if ((event as KeyboardEvent).key !== 'Escape' || isDrawing() || !popup.isOpen()) return;
    event.preventDefault();
    close();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    close();
    layer.off('click', clicked);
    layer.off('remove', destroy);
    map.off('pm:drawstart', close);
    keyboardTarget.removeEventListener('keydown', escape);
  }

  layer.on('click', clicked);
  layer.on('remove', destroy);
  map.on('pm:drawstart', close);
  keyboardTarget.addEventListener('keydown', escape);
  return { destroy };
}
