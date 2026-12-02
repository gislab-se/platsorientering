import 'leaflet/dist/leaflet.css';
import './style.css';
import { createMap } from './map/createMap';
import { Control, DomEvent, geoJSON, popup } from 'leaflet';
import type { Polygon } from 'leaflet';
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
const analysis = document.querySelector<HTMLElement>('#analysis-status')!;
const form = document.querySelector<HTMLFormElement>('#municipality-form')!;
const queryInput = document.querySelector<HTMLInputElement>('#municipality-query')!;
const areaSelection = createAreaSelection();
const statistics = createMunicipalityStatistics();
const overview = document.querySelector<HTMLElement>('#municipality-overview-content')!;
let keepMunicipalityReferenceOnClear = false;
statistics.subscribe(state => {
  const selection = areaSelection.getState();
  renderMunicipalityOverview(overview, state, selection.status === 'ready' ? selection.area.geometrySource : null);
  if (state.status === 'idle' && (keepMunicipalityReferenceOnClear
    || (selection.status === 'ready' && selection.area.selection.kind === 'drawn'))) {
    overview.textContent = '';
  }
});
areaSelection.subscribe(state => { void statistics.updateSelection(state); });
const { selectMunicipality } = areaSelection;
const drawArea = mountDrawArea({
  map: leafletMap,
  start: document.querySelector<HTMLButtonElement>('#draw-start')!,
  edit: document.querySelector<HTMLButtonElement>('#draw-edit')!,
  remove: document.querySelector<HTMLButtonElement>('#draw-remove')!,
  finish: document.querySelector<HTMLButtonElement>('#draw-finish')!,
  cancel: document.querySelector<HTMLButtonElement>('#draw-cancel')!,
  status: document.querySelector<HTMLElement>('#draw-status')!,
  selectDrawnArea: areaSelection.selectDrawnArea,
  clearDrawnArea: () => {
    // Bara denna uttryckliga borttagning behåller kommunens referenslager.
    // clear() publicerar synkront; övrig rensning behåller sitt tidigare beteende.
    keepMunicipalityReferenceOnClear = true;
    try { areaSelection.clear(); }
    finally { keepMunicipalityReferenceOnClear = false; }
  },
  getDrawnGeometry: () => {
    const selection = areaSelection.getState();
    return selection.status === 'ready' && selection.area.selection.kind === 'drawn'
      ? selection.area.geometry : null;
  },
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

// Kartan och panelen läser samma bekräftade val. Söktexten är en separat fråga.
areaSelection.subscribe(state => {
  drawArea.setSelectionBusy(state.status === 'loading');
  if (state.status === 'loading') {
    municipalitySearch.clearResults();
    placeSearch.clearResults();
  }
  const boundary = areaLayers.update(state, { keepMunicipalityReference: keepMunicipalityReferenceOnClear });
  renderAreaLegend(areaLegend.getContainer()!, areaLayers.getLegendState());
  areaLegendLayout.update();
  selectionStatus.removeAttribute('aria-busy');
  analysis.textContent = 'Analysfunktioner är planerade och ännu inte tillgängliga.';
  if (state.status === 'ready' && boundary) {
    const { area } = state;
    const code = area.selection.kind === 'municipality' ? area.selection.municipalityCode : '';
    if (area.selection.kind === 'drawn') {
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
    if (area.selection.kind === 'municipality') {
      leafletMap.fitBounds(boundary.getBounds(), { padding: [24, 24], maxZoom: 11 });
    }
    const selectionLabel = document.createElement('span');
    selectionLabel.className = 'selected-municipality-label';
    selectionLabel.textContent = area.selection.kind === 'municipality' ? 'VALD KOMMUN' : 'VALT OMRÅDE';
    const selectionName = document.createElement('span');
    selectionName.className = 'selected-municipality-name';
    selectionName.textContent = area.selection.kind === 'municipality' ? `${area.name} (${code})` : area.name;
    selectionStatus.replaceChildren(selectionLabel, selectionName);
    analysis.textContent = area.selection.kind === 'municipality'
      ? `Område: ${area.name}. Kommunstatistiken visas i Kommunöversikt. Analys av befolkningsrutor kommer senare.`
      : 'Område: Eget område. Befolkningsanalys för ritade områden är ännu inte tillgänglig.';
  } else if (state.status === 'loading') {
    selectionStatus.textContent = 'Hämtar kommun…';
    selectionStatus.setAttribute('aria-busy', 'true');
  } else if (state.status === 'idle') {
    selectionStatus.textContent = keepMunicipalityReferenceOnClear ? 'Inget område valt.' : 'Ingen kommun vald.';
  } else if (state.status === 'empty' || state.status === 'error') {
    selectionStatus.textContent = state.message;
  }
});

leafletMap.on('click', event => {
  if (drawArea.blocksMapSelection()) return;
  void selectMunicipality({ lat: event.latlng.lat, lon: event.latlng.lng });
});
