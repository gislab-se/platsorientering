import type { Map } from 'leaflet';
import type { AreaControlsState, mountDrawArea } from './drawArea.ts';

type AreaController = Pick<ReturnType<typeof mountDrawArea>,
  'startDrawing' | 'startEditing' | 'startMoving' | 'confirm' | 'cancel' | 'removeDrawnArea' | 'undo' | 'redo' | 'subscribe' | 'getControlsState'>;
type Tool = 'polygon' | 'edit' | 'move' | 'undo' | 'redo' | 'finish' | 'cancel' | 'remove';
const tools: { key: Tool; title: string; icon: string }[] = [
  { key: 'polygon', title: 'Polygon', icon: 'leaflet-pm-icon-polygon' },
  { key: 'edit', title: 'Flytta hörn', icon: 'leaflet-pm-icon-edit' },
  { key: 'move', title: 'Flytta område', icon: 'leaflet-pm-icon-drag' },
  { key: 'undo', title: 'Ångra', icon: 'area-tool-undo-icon' },
  { key: 'redo', title: 'Gör om', icon: 'area-tool-redo-icon' },
  { key: 'finish', title: 'Klar', icon: 'area-tool-check' },
  { key: 'cancel', title: 'Avbryt', icon: 'area-tool-close' },
  { key: 'remove', title: 'Ta bort område', icon: 'leaflet-pm-icon-delete' },
];

/** Geoman-vy över områdeskontrollern, utan egna kartlägen. */
export function mountAreaToolbar(map: Map, controller: AreaController) {
  const toolbar = map.pm.Toolbar;
  const buttons = new globalThis.Map<Tool, HTMLAnchorElement>();
  let state = controller.getControlsState();
  let focusKey: Tool = 'polygon';
  let destroyed = false;
  const name = (key: Tool) => `area-${key}`;
  const disabled = (key: Tool) => state.busy || (key === 'finish' || key === 'cancel'
    ? state.mode === 'idle'
    : state.mode !== 'idle' || (key === 'undo' ? !state.canUndo : key === 'redo' ? !state.canRedo
      : key !== 'polygon' && !state.hasDrawnArea));
  const focusTarget = (key: Tool) => ({ focus: () => {
    const target = !disabled(key) ? key : key === 'undo' && !disabled('redo') ? 'redo'
      : key === 'redo' && !disabled('undo') ? 'undo' : 'polygon';
    buttons.get(target)?.focus({ preventScroll: true });
  } });

  function run(key: Tool) {
    if (destroyed || disabled(key)) return;
    if (key === 'polygon') controller.startDrawing(focusTarget('polygon'));
    else if (key === 'edit') controller.startEditing(focusTarget('edit'));
    else if (key === 'move') controller.startMoving(focusTarget('move'));
    else if (key === 'undo') controller.undo(focusTarget('undo'));
    else if (key === 'redo') controller.redo(focusTarget('redo'));
    else if (key === 'finish') controller.confirm();
    else if (key === 'cancel') controller.cancel();
    else controller.removeDrawnArea(focusTarget('polygon'));
    if ((key === 'polygon' || key === 'edit' || key === 'move') && state.mode !== 'idle') buttons.get('finish')?.focus();
  }

  map.pm.addControls({
    position: 'topleft', oneBlock: true,
    drawControls: false, editControls: false, optionsControls: false, customControls: true,
    drawMarker: false, drawCircleMarker: false, drawPolyline: false, drawRectangle: false,
    drawPolygon: false, drawCircle: false, drawText: false,
    editMode: false, dragMode: false, cutPolygon: false, removalMode: false, rotateMode: false,
  });
  for (const tool of tools) {
    toolbar.createCustomControl({
      name: name(tool.key), block: 'custom', title: tool.title,
      className: `${tool.icon} area-tool-${tool.key}`,
      toggle: false, disableOtherButtons: false, disableByOtherButtons: false,
      onClick: () => run(tool.key),
    });
  }
  toolbar.changeControlOrder(tools.map(tool => name(tool.key)));
  // Geoman bygger om kontrollernas DOM när ordningen ändras. Läs knapparna därefter.
  const container = toolbar.getButton(name('polygon'))!.getContainer()!;
  container.classList.add('area-toolbar');
  container.setAttribute('role', 'toolbar');
  container.setAttribute('aria-label', 'Verktyg för eget område');
  container.setAttribute('aria-orientation', 'vertical');
  function resize() {
    const zoom = map.getContainer().querySelector('.leaflet-control-zoom');
    const zoomHeight = zoom?.getBoundingClientRect().height ?? 64;
    const attributionHeight = map.getContainer().querySelector('.leaflet-control-attribution')?.getBoundingClientRect().height ?? 0;
    container.style.maxHeight = `${Math.max(44, map.getSize().y - zoomHeight - attributionHeight - 26)}px`;
  }
  resize();
  map.on('resize layeradd layerremove', resize);
  const stopMapScroll = (event: Event) => event.stopPropagation();
  container.addEventListener('wheel', stopMapScroll, { passive: true });
  container.addEventListener('touchmove', stopMapScroll, { passive: true });
  for (const tool of tools) {
    const button = container.querySelector(`.area-tool-${tool.key}`)!.closest('a')!;
    button.setAttribute('aria-label', tool.title);
    button.setAttribute('title', tool.title);
    button.setAttribute('aria-controls', 'map');
    button.setAttribute('aria-describedby', 'draw-help');
    button.dataset.areaTool = tool.key;
    buttons.set(tool.key, button);
  }

  function tabStops() {
    if (disabled(focusKey)) focusKey = tools.find(tool => !disabled(tool.key))?.key ?? 'polygon';
    for (const [key, button] of buttons) button.tabIndex = key === focusKey && !disabled(key) ? 0 : -1;
  }
  const cleanups: (() => void)[] = [];
  for (const [key, button] of buttons) {
    const focused = () => {
      focusKey = key; tabStops();
      const box = button.getBoundingClientRect(), frame = container.getBoundingClientRect();
      if (box.top < frame.top) container.scrollTop -= frame.top - box.top;
      else if (box.bottom > frame.bottom) container.scrollTop += box.bottom - frame.bottom;
    };
    const keydown = (event: KeyboardEvent) => {
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat && !disabled(key)) button.click();
      } else if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        const enabled = tools.filter(tool => !disabled(tool.key)).map(tool => tool.key);
        if (!enabled.length) return;
        const index = enabled.indexOf(key);
        const next = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled.at(-1)!
          : enabled[(index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length];
        buttons.get(next)?.focus();
      }
    };
    button.addEventListener('focus', focused);
    button.addEventListener('keydown', keydown);
    cleanups.push(() => {
      button.removeEventListener('focus', focused);
      button.removeEventListener('keydown', keydown);
    });
  }
  const unsubscribe = controller.subscribe(next => {
    state = next;
    for (const [key, button] of buttons) {
      toolbar.setButtonDisabled(name(key), disabled(key));
      if (key === 'polygon' || key === 'edit' || key === 'move') {
        const pressed = state.mode === (key === 'polygon' ? 'draw' : key);
        button.setAttribute('aria-pressed', String(pressed));
      }
    }
    tabStops();
  });

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unsubscribe();
      map.off('resize layeradd layerremove', resize);
      container.removeEventListener('wheel', stopMapScroll);
      container.removeEventListener('touchmove', stopMapScroll);
      for (const cleanup of cleanups) cleanup();
      for (const tool of tools) toolbar.deleteControl(name(tool.key));
    },
  };
}
