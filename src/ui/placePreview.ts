import { DomEvent, icon, marker } from 'leaflet';
import type { Map as LeafletMap } from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import type { Place } from '../domain/place';
import { loadPlacePreview } from '../providers/placePreview.ts';
import { createPlaceSelection, placeKey } from '../state/placeSelection.ts';
import { createPlaceMarkers } from '../map/placeMarkers.ts';

const typeLabels: Record<string, string> = { city: 'Stad', town: 'Ort', village: 'By',
  hamlet: 'Mindre by', isolated_dwelling: 'Enstaka bebyggelse' };

export function mountPlacePreview({ map, root, information, canSelect }: {
  map: LeafletMap;
  root: HTMLElement;
  information: HTMLElement;
  canSelect: () => boolean;
}) {
  const selection = createPlaceSelection();
  const show = root.querySelector<HTMLButtonElement>('#show-place-preview')!;
  const results = root.querySelector<HTMLUListElement>('#place-preview-results')!;
  const status = root.querySelector<HTMLElement>('#place-preview-status')!;
  const content = information.querySelector<HTMLElement>('#place-information-content')!;
  const buttons = new Map<string, HTMLButtonElement>();
  const pointIcon = icon({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow,
    iconSize: [25, 41], iconAnchor: [12, 41], shadowSize: [41, 41] });
  const center = (position: Place['position']) => {
    const [longitude, latitude] = position.coordinates;
    map.setView([latitude, longitude], Math.max(map.getZoom(), 14), { animate: false });
  };
  const select = (place: Place) => {
    if (!canSelect()) return;
    const previous = selection.getState().selected;
    // Ett uttryckligt återval visar platsen igen även efter manuell panorering/kommunval.
    if (previous && placeKey(previous.source) === placeKey(place.source)) center(place.position);
    else selection.select(place.source);
  };
  const markers = createPlaceMarkers({
    onSelect: select,
    center,
    createMarker: (place, click) => {
      const layer = marker([place.position.coordinates[1], place.position.coordinates[0]], {
        icon: pointIcon, title: `${place.context} – simulerat platsval`, alt: place.context,
        keyboard: true, autoPanOnFocus: false, bubblingMouseEvents: false, pmIgnore: true,
      }).addTo(map);
      const element = layer.getElement()!;
      element.dataset.placeRef = place.source.objectId;
      element.setAttribute('aria-label', `${place.context}, ${typeLabels[place.type] ?? place.type}, OSM ${place.source.objectId}, simulerade data`);
      const clicked = (event: unknown) => { DomEvent.stopPropagation(event as Event); click(); };
      const keydown = (event: KeyboardEvent) => {
        if (event.key === ' ') { event.preventDefault(); event.stopPropagation(); click(); }
      };
      layer.on('click', clicked);
      element.addEventListener('keydown', keydown);
      return {
        setSelected(value) { element.setAttribute('aria-pressed', String(value)); },
        setInteractive(value) {
          element.style.pointerEvents = value ? '' : 'none';
          element.tabIndex = value ? 0 : -1;
          element.setAttribute('aria-disabled', String(!value));
        },
        remove() { element.removeEventListener('keydown', keydown); layer.off('click', clicked); layer.remove(); },
      };
    },
  });
  let renderedRevision = -1;
  const unsubscribe = selection.subscribe(state => {
    if (state.revision !== renderedRevision) {
      results.replaceChildren();
      buttons.clear();
      for (const place of state.results?.places ?? []) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        const name = document.createElement('strong');
        const location = document.createElement('span');
        const metadata = document.createElement('small');
        // Kort etikett från källans befintliga kontext, inte en beräknad närmaste ort.
        const contextPart = place.context.split(',')[1]?.trim();
        name.textContent = contextPart && contextPart !== place.municipality && contextPart !== place.county
          ? `${place.name} – ${contextPart}` : place.name;
        location.textContent = [place.municipality, place.county].filter(Boolean).join(' · ');
        metadata.textContent = `${typeLabels[place.type] ?? place.type} · OSM ${place.source.objectId}`;
        button.append(name, location, metadata);
        button.title = place.context;
        button.setAttribute('aria-label', `${place.context} · ${typeLabels[place.type] ?? place.type} · OSM ${place.source.objectId}`);
        button.dataset.placeRef = place.source.objectId;
        button.disabled = !canSelect();
        button.addEventListener('click', () => select(place));
        buttons.set(placeKey(place.source), button);
        item.append(button);
        results.append(item);
      }
      renderedRevision = state.revision;
    }
    buttons.forEach((button, key) => button.setAttribute('aria-pressed', String(Boolean(state.selected && placeKey(state.selected.source) === key))));
    markers.update(state);
    content.replaceChildren();
    information.hidden = !state.selected;
    if (state.selected) {
      const place = state.selected;
      const list = document.createElement('dl');
      for (const [term, value] of [['Namn', place.name], ['Typ', typeLabels[place.type] ?? place.type], ['Kontext', place.context]]) {
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = term;
        dd.textContent = value;
        list.append(dt, dd);
      }
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = 'Källa';
      const link = document.createElement('a');
      link.textContent = `OpenStreetMap · ${place.source.objectId}`;
      link.href = place.source.url;
      dd.append(link);
      list.append(dt, dd);
      content.append(list);
    }
    status.textContent = state.results
      ? `${state.results.places.length} provträffar. ${state.selected ? 'Vald plats: ' + state.selected.context : 'Ingen plats är vald.'}`
      : 'Inga provdata är laddade.';
  });
  const display = () => { if (canSelect()) selection.showResults(loadPlacePreview()); };
  show.addEventListener('click', display);
  root.hidden = false;
  return {
    updateInteraction() {
      const blocked = !canSelect();
      show.disabled = blocked;
      buttons.forEach(button => { button.disabled = blocked; });
      markers.setBlocked(blocked);
    },
    destroy() {
      unsubscribe();
      markers.destroy();
      show.removeEventListener('click', display);
      root.hidden = true;
      information.hidden = true;
    },
  };
}
