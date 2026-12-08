import type { AreaLegendState } from './areaLayers.ts';
import type { Map, Popup, PopupEvent } from 'leaflet';

/** Beskriver bara synliga bekräftade lager, aldrig utkast eller statistik. */
export function renderAreaLegend(container: HTMLElement, state: AreaLegendState) {
  container.classList.add('area-legend');
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', 'Teckenförklaring för områden');
  container.replaceChildren();
  container.hidden = !state.municipality && !state.hasDrawnArea;
  if (container.hidden) return;

  const document = container.ownerDocument;
  const list = document.createElement('ul');
  const row = (kind: 'municipality' | 'drawn', label: string) => {
    const item = document.createElement('li');
    item.className = 'area-legend-row';
    const line = document.createElement('span');
    line.className = `area-legend-line area-legend-line-${kind}`;
    line.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.className = 'area-legend-label';
    text.textContent = label;
    item.append(line, text);
    list.append(item);
  };
  if (state.municipality) {
    const { name, role } = state.municipality;
    row('municipality', `${name} – ${role === 'selected' ? 'vald kommun' : 'referens'}`);
  }
  if (state.hasDrawnArea) row('drawn', 'Eget område');
  container.append(list);
}

/** Flytta endast legendkortet vid kollision; popupens position och beteende ändras inte. */
export function mountAreaLegendLayout(map: Map, container: HTMLElement) {
  let popup: Popup | null = null;
  function update() {
    container.style.marginTop = '';
    if (container.hidden || !popup?.isOpen()) return;
    const popupElement = popup.getElement();
    if (!popupElement) return;
    const card = container.getBoundingClientRect();
    const info = popupElement.getBoundingClientRect();
    if (card.left >= info.right || card.right <= info.left || card.top >= info.bottom || card.bottom <= info.top) return;
    const frame = map.getContainer().getBoundingClientRect();
    if (info.bottom + card.height + 10 <= frame.bottom) {
      container.style.marginTop = `${info.bottom - frame.top + 10}px`;
    } else if (info.top - card.height - 10 >= frame.top + 10) {
      container.style.marginTop = `${info.top - frame.top - card.height - 10}px`;
    }
  }
  const opened = (event: PopupEvent) => { popup = event.popup; update(); };
  const closed = () => { popup = null; update(); };
  map.on('popupopen', opened);
  map.on('popupclose', closed);
  map.on('moveend resize', update);
  return {
    update,
    destroy() {
      map.off('popupopen', opened);
      map.off('popupclose', closed);
      map.off('moveend resize', update);
    },
  };
}
