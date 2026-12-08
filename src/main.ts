import 'leaflet/dist/leaflet.css';
import './style.css';
import { createMap } from './map/createMap';
import { Control, DomEvent, geoJSON, popup } from 'leaflet';
import type { Polygon } from 'leaflet';
import type { AreaOfInterest } from './domain/contracts';
import { createAreaSelection } from './state/areaSelection';
import { mountMunicipalitySearch } from './ui/municipalitySearch';
import { createMunicipalityStatistics } from './state/municipalityStatistics';
import { renderMunicipalityOverview } from './ui/municipalityOverview';
import { mountPlaceSearch } from './ui/placeSearch';
import { mountDrawArea } from './map/drawArea';
import { mountDrawnAreaPopup } from './map/drawnAreaPopup';
import { createAreaLayers } from './map/areaLayers';
import { mountAreaToolbar } from './map/areaToolbar';
import { mountAreaLegendLayout, renderAreaLegend } from './map/areaLegend';

const mapElement = document.querySelector<HTMLElement>('#map');
const statusElement = document.querySelector<HTMLElement>('#map-status');
const resetButton = document.querySelector<HTMLButtonElement>('#reset-map');

if (!mapElement || !statusElement || !resetButton) {
  throw new Error('Sidans kartbehållare, status eller knapp saknas.');
}

const { resetView, leafletMap } = createMap(mapElement, statusElement);
resetButton.addEventListener('click', resetView);

const selectionStatus = document.querySelector<HTMLElement>('#selection-status')!;
const drawnSelectionSection = document.querySelector<HTMLElement>('#drawn-area-selection')!;
const municipalitySection = document.querySelector<HTMLElement>('#municipality-overview')!;
const municipalitySelectionStatus = document.querySelector<HTMLElement>('#municipality-selection-status')!;
const analysis = document.querySelector<HTMLElement>('#analysis-status')!;
const form = document.querySelector<HTMLFormElement>('#municipality-form')!;
const queryInput = document.querySelector<HTMLInputElement>('#municipality-query')!;
const areaSelection = createAreaSelection();
const statistics = createMunicipalityStatistics();
const overview = document.querySelector<HTMLElement>('#municipality-overview-content')!;
function renderOverview() {
  const selection = areaSelection.getState();
  renderMunicipalityOverview(overview, statistics.getState(),
    selection.status === 'ready' ? selection.area.geometrySource : null,
    { hasDrawnArea: Boolean(areaSelection.getDrawnArea()) });
}
statistics.subscribe(renderOverview);
areaSelection.subscribe(state => { void statistics.updateSelection(state); });
const { selectMunicipality } = areaSelection;
const drawArea = mountDrawArea({
  map: leafletMap,
  status: document.querySelector<HTMLElement>('#draw-status')!,
  selectDrawnArea: areaSelection.selectDrawnArea,
  clearDrawnArea: areaSelection.clearDrawnArea,
  getDrawnGeometry: () => areaSelection.getDrawnArea()?.geometry ?? null,
  createEditDraft: geometry => {
    const copy = geoJSON(geometry, {
      pmIgnore: false,
      style: { color: '#2563eb', weight: 3, dashArray: '6 4', fillColor: '#93c5fd', fillOpacity: 0.15 },
    }).getLayers()[0] as Polygon;
    return copy.addTo(leafletMap);
  },
});
const areaToolbar = mountAreaToolbar(leafletMap, drawArea);
leafletMap.once('unload', () => areaToolbar.destroy());
// Endast lokalt Vite-utvecklingsläge. Ingen provadapter eller Nominatim ansluts i produktion.
if (import.meta.env.DEV) {
  void import('./ui/placePreview').then(({ mountPlacePreview }) => {
    const preview = mountPlacePreview({
      map: leafletMap,
      root: document.querySelector<HTMLElement>('#place-preview')!,
      information: document.querySelector<HTMLElement>('#place-information')!,
      canSelect: () => {
        const controls = drawArea.getControlsState();
        return controls.mode === 'idle' && !controls.busy;
      },
    });
    const unsubscribe = drawArea.subscribe(() => preview.updateInteraction());
    leafletMap.once('unload', () => { unsubscribe(); preview.destroy(); });
  });
}
const municipalitySearch = mountMunicipalitySearch({
  form,
  input: queryInput,
  results: document.querySelector<HTMLUListElement>('#municipality-results')!,
  status: document.querySelector<HTMLElement>('#municipality-search-status')!,
  onSelect: code => { void selectMunicipality(code); },
});
const placeSearch = mountPlaceSearch({
  form: document.querySelector<HTMLFormElement>('#place-form')!,
  input: document.querySelector<HTMLInputElement>('#place-query')!,
  filter: document.querySelector<HTMLSelectElement>('#place-municipality')!,
  results: document.querySelector<HTMLUListElement>('#place-results')!,
  status: document.querySelector<HTMLElement>('#place-status')!,
  attribution: document.querySelector<HTMLElement>('#place-attribution')!,
  onSelectMunicipality: code => { void selectMunicipality(code); },
});
const areaLayers = createAreaLayers(area => {
  const attribution = area.geometrySource?.attribution;
  const attributionText = attribution?.status === 'known' ? attribution.value.join(' · ') : '';
  const attributionElement = document.createElement('span');
  attributionElement.textContent = attributionText;
  return geoJSON(area.geometry, {
    attribution: attributionElement.innerHTML,
    style: area.selection.kind === 'drawn'
      ? { color: '#2563eb', weight: 3, fillColor: '#93c5fd', fillOpacity: 0.25 }
      : { color: '#17594c', weight: 3, fillColor: '#48b99a', fillOpacity: 0.3 },
    interactive: area.selection.kind === 'drawn',
  }).addTo(leafletMap);
});

const areaLegend = new Control({ position: 'topright' });
areaLegend.onAdd = () => {
  const element = document.createElement('div');
  renderAreaLegend(element, areaLayers.getLegendState());
  DomEvent.disableClickPropagation(element);
  DomEvent.disableScrollPropagation(element);
  return element;
};
areaLegend.addTo(leafletMap);
const areaLegendLayout = mountAreaLegendLayout(leafletMap, areaLegend.getContainer()!);
leafletMap.once('unload', () => areaLegendLayout.destroy());

// Kommun/P4 och eget område har oberoende prenumerationer och lager.
function refreshLegend() {
  renderAreaLegend(areaLegend.getContainer()!, areaLayers.getLegendState());
  areaLegendLayout.update();
}
function renderSelection() {
  const state = areaSelection.getState();
  const drawn = areaSelection.getDrawnArea();
  const municipality = state.status === 'ready' ? state.area : null;
  drawnSelectionSection.hidden = !drawn;
  selectionStatus.textContent = drawn ? 'Bekräftat' : '';
  municipalitySection.hidden = !municipality;
  municipalitySelectionStatus.hidden = Boolean(municipality);
  municipalitySelectionStatus.removeAttribute('aria-busy');
  if (state.status === 'loading' || (state.status === 'ready' && state.pendingMunicipality)) {
    municipalitySelectionStatus.setAttribute('aria-busy', 'true');
  }
  analysis.textContent = 'Analysfunktioner är planerade och ännu inte tillgängliga.';
  if (drawn || municipality) {
    analysis.textContent = drawn
      ? 'Område: Eget område. Kommunöversikt gäller enbart den valda kommunen, inte det ritade området. Befolkningsanalys för ritade områden är ännu inte tillgänglig.'
      : `Område: ${municipality!.name}. Kommunstatistiken visas i Kommunöversikt. Analys av befolkningsrutor kommer senare.`;
  }
  if (state.status === 'loading') municipalitySelectionStatus.textContent = 'Hämtar kommun…';
  else if (state.status === 'empty' || state.status === 'error') municipalitySelectionStatus.textContent = state.message;
  else municipalitySelectionStatus.textContent = 'Ingen kommun vald.';
}
let renderedMunicipality: AreaOfInterest | undefined;
areaSelection.subscribe(state => {
  const busy = state.status === 'loading' || (state.status === 'ready' && Boolean(state.pendingMunicipality));
  drawArea.setSelectionBusy(busy, {
    message: state.status === 'ready' ? state.selectionError
      : state.status === 'error' || state.status === 'empty' ? state.message : undefined,
  });
  if (busy) {
    municipalitySearch.clearResults();
    placeSearch.clearResults();
  }
  const boundary = areaLayers.updateMunicipality(state);
  const municipality = state.status === 'ready' ? state.area : undefined;
  if (municipality && municipality !== renderedMunicipality && boundary) {
    leafletMap.fitBounds(boundary.getBounds(), { padding: [24, 24], maxZoom: 11 });
  }
  renderedMunicipality = municipality;
  refreshLegend();
  renderSelection();
});
areaSelection.subscribeDrawnArea(area => {
  renderOverview();
  const boundary = areaLayers.updateDrawnArea(area);
  if (area && boundary) {
    const content = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = 'Eget område';
    const status = document.createElement('span');
    status.className = 'drawn-area-popup-status';
    status.textContent = 'Bekräftat';
    const description = document.createElement('p');
    description.textContent = 'Ingen kommunstatistik för det ritade området. Befolkningsanalys är ännu inte tillgänglig.';
    content.append(title, status, description);
    mountDrawnAreaPopup({
      map: leafletMap, layer: boundary,
      popup: popup({ className: 'drawn-area-popup', maxWidth: 240 }).setContent(content),
      isDrawing: drawArea.blocksMapSelection,
      // Leaflets implementation tar även emot sitt inpackade mushändelseobjekt.
      stopPropagation: event => DomEvent.stopPropagation(event as unknown as Event),
    });
  }
  refreshLegend();
  renderSelection();
});

leafletMap.on('click', event => {
  if (drawArea.blocksMapSelection()) return;
  void selectMunicipality({ lat: event.latlng.lat, lon: event.latlng.lng });
});
