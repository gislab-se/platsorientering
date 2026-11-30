import * as L from 'leaflet';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import { swedenInitialBounds } from '../config/mapConfig';

// Endast kartan ansluts i denna lokala provintegration. Befintliga lager undantas.
L.PM.setOptIn(true);

export function createMap(container: HTMLElement, status: HTMLElement) {
  const swedenBounds = L.latLngBounds(swedenInitialBounds);
  const leafletMap = L.map(container, { scrollWheelZoom: true, pmIgnore: false });
  const resetView = () => leafletMap.fitBounds(swedenBounds, { padding: [16, 16] });
  resetView();

  const background = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  });

  let hasTileError = false;
  background.on('loading', () => {
    hasTileError = false;
    status.textContent = 'Laddar bakgrundskartan…';
  });
  background.on('tileerror', () => {
    hasTileError = true;
    status.textContent = 'Delar av bakgrundskartan kunde inte hämtas. Kontrollera internetanslutningen och försök ladda om sidan.';
  });
  background.on('load', () => {
    if (!hasTileError) status.textContent = 'Bakgrundskartan är laddad.';
  });
  background.addTo(leafletMap);

  const resizeObserver = new ResizeObserver(() => leafletMap.invalidateSize());
  resizeObserver.observe(container);

  return { resetView, leafletMap };
}
