import type { Map, Polygon, PM } from 'leaflet';
import type { createAreaSelection } from '../state/areaSelection.ts';
import { drawnGeometryCrs, parseDrawnPolygon } from '../domain/drawnPolygon.ts';
import type { Wgs84AreaGeometry } from '../domain/contracts.ts';

export interface AreaControlsState {
  mode: 'idle' | 'draw' | 'edit';
  busy: boolean;
  hasDrawnArea: boolean;
}
type FocusTarget = Pick<HTMLElement, 'focus'>;

interface DrawAreaOptions {
  map: Map;
  start: HTMLButtonElement;
  edit: HTMLButtonElement;
  remove: HTMLButtonElement;
  finish: HTMLButtonElement;
  cancel: HTMLButtonElement;
  status: HTMLElement;
  selectDrawnArea: ReturnType<typeof createAreaSelection>['selectDrawnArea'];
  getDrawnGeometry: () => Wgs84AreaGeometry | null;
  createEditDraft: (geometry: Wgs84AreaGeometry) => Polygon;
  clearDrawnArea: () => void;
  keyboardTarget?: Pick<Document, 'addEventListener' | 'removeEventListener'>;
}

/** Geoman äger bara utkastet. Bekräftad geometri renderas genom det gemensamma valet. */
export function mountDrawArea(options: DrawAreaOptions) {
  const { map, start, edit, remove, finish, cancel, status, selectDrawnArea, getDrawnGeometry, createEditDraft, clearDrawnArea } = options;
  const keyboardTarget = options.keyboardTarget ?? document;
  let active = false;
  let editing = false;
  let busy = false;
  let draft: Polygon | null = null;
  let returnFocus: FocusTarget = start;
  const listeners = new Set<(state: AreaControlsState) => void>();

  const getControlsState = (): AreaControlsState => ({
    mode: active ? editing ? 'edit' : 'draw' : 'idle',
    busy, hasDrawnArea: Boolean(getDrawnGeometry()),
  });

  function render(message?: string, error = false) {
    start.disabled = active || busy;
    start.setAttribute('aria-pressed', String(active && !editing));
    edit.disabled = active || busy || !getDrawnGeometry();
    edit.setAttribute('aria-pressed', String(active && editing));
    remove.disabled = active || busy || !getDrawnGeometry();
    finish.disabled = !active;
    cancel.disabled = !active;
    if (message !== undefined) {
      status.textContent = message;
      status.setAttribute('role', error ? 'alert' : 'status');
      status.setAttribute('aria-live', error ? 'assertive' : 'polite');
    }
    const state = getControlsState();
    for (const listener of listeners) listener(state);
  }

  function begin(focusTarget: FocusTarget = start) {
    if (active || busy) return;
    returnFocus = focusTarget;
    active = true;
    map.pm.enableDraw('Polygon', {
      snappable: false, allowSelfIntersection: false, continueDrawing: false,
      tooltips: false,
      pathOptions: { color: '#17594c', weight: 3, fillColor: '#48b99a', fillOpacity: 0.2, pmIgnore: true },
    });
    render('Klicka ut minst tre hörn på kartan och tryck Klar. Tidigare val och kommunstatistik behålls tills du bekräftar. Avbryt eller Esc avbryter.');
  }

  function beginEdit(focusTarget: FocusTarget = edit) {
    if (active || busy) return;
    const geometry = getDrawnGeometry();
    if (!geometry) return;
    returnFocus = focusTarget;
    try {
      const copy = parseDrawnPolygon(geometry);
      active = true;
      editing = true;
      map.closePopup();
      draft = createEditDraft(copy);
      if (!draft.pm) throw new Error('Geoman kunde inte anslutas till redigeringskopian.');
      draft.pm.enable({
        snappable: false, allowSelfIntersection: false,
        hideMiddleMarkers: true, preventMarkerRemoval: true,
        addVertexValidation: () => false, removeVertexValidation: () => false,
        allowRemoval: false, allowCutting: false, allowRotation: false, draggable: false,
      });
      render('Flytta polygonens hörn och tryck Klar. Avbryt eller Esc behåller den tidigare formen.');
    } catch (error) {
      draft?.pm?.disable();
      draft?.remove();
      draft = null;
      active = false;
      editing = false;
      render(error instanceof Error ? error.message : 'Redigeringen kunde inte starta.', true);
    }
  }

  function created(event: Parameters<PM.CreateEventHandler>[0]) {
    if (!active || editing || event.shape !== 'Polygon') return;
    draft = event.layer as Polygon;
    draft.setStyle({ dashArray: '6 4' });
    render('Polygonen är sluten men inte bekräftad. Tryck Klar för att välja området, eller Avbryt.');
  }

  function confirm() {
    if (!active) return;
    if (!draft && !editing) map.pm.finishDraw();
    // Geoman kan returnera true även när en degenererad form inte ger pm:create.
    if (!draft) {
      render('Polygonen kan inte bekräftas. Rita minst tre olika hörn som inte ligger på en rak linje och undvik korsande kanter.', true);
      return;
    }
    try {
      const geometry = parseDrawnPolygon(draft.toGeoJSON(false).geometry);
      const result = selectDrawnArea(geometry, drawnGeometryCrs);
      if (!result.ok) {
        render(result.message, true);
        return;
      }
    } catch (error) {
      render(`${error instanceof Error ? error.message : 'Ogiltig polygon.'} Avbryt och rita på nytt.`, true);
      return;
    }
    const trigger = returnFocus;
    if (editing) draft.pm?.disable();
    else map.pm.disableDraw();
    draft.remove();
    draft = null;
    active = false;
    editing = false;
    render('');
    trigger.focus();
  }

  function cancelDraft(restoreFocus = true) {
    if (!active) return;
    const trigger = returnFocus;
    const message = editing ? 'Redigeringen är avbruten. Tidigare form är oförändrad.'
      : 'Ritningen är avbruten. Tidigare val och statistik är oförändrade.';
    if (editing) draft?.pm?.disable();
    else map.pm.disableDraw();
    active = false;
    editing = false;
    draft?.remove();
    draft = null;
    render(message);
    if (restoreFocus) trigger.focus();
  }
  const clickedCancel = () => cancelDraft();
  const removeDrawnArea = (focusTarget: FocusTarget = start) => {
    if (active || busy || !getDrawnGeometry()) return;
    clearDrawnArea();
    render('Området är borttaget.');
    focusTarget.focus();
  };
  const clickedStart = () => begin();
  const clickedEdit = () => beginEdit();
  const clickedRemove = () => removeDrawnArea();
  const escape = (event: Event) => {
    if ((event as KeyboardEvent).key !== 'Escape' || !active) return;
    event.preventDefault();
    event.stopPropagation();
    cancelDraft();
  };

  start.addEventListener('click', clickedStart);
  edit.addEventListener('click', clickedEdit);
  remove.addEventListener('click', clickedRemove);
  finish.addEventListener('click', confirm);
  cancel.addEventListener('click', clickedCancel);
  keyboardTarget.addEventListener('keydown', escape, true);
  map.on('pm:create', created);
  render();

  return {
    startDrawing: begin,
    startEditing: beginEdit,
    confirm,
    cancel: () => cancelDraft(),
    removeDrawnArea,
    getControlsState,
    subscribe(listener: (state: AreaControlsState) => void) {
      listeners.add(listener);
      listener(getControlsState());
      return () => { listeners.delete(listener); };
    },
    // Även ett slutet utkast spärrar kartval tills Klar/Avbryt har aktiverats.
    blocksMapSelection: () => active,
    setSelectionBusy(value: boolean) {
      const wasBusy = busy;
      if (value) cancelDraft(false);
      busy = value;
      render(value ? 'Vänta tills kommunvalet är klart innan du ritar.'
        : wasBusy ? 'Välj Rita område för att börja ett nytt utkast.' : undefined);
    },
    destroy() {
      cancelDraft(false);
      start.removeEventListener('click', clickedStart);
      edit.removeEventListener('click', clickedEdit);
      remove.removeEventListener('click', clickedRemove);
      finish.removeEventListener('click', confirm);
      cancel.removeEventListener('click', clickedCancel);
      keyboardTarget.removeEventListener('keydown', escape, true);
      map.off('pm:create', created);
      listeners.clear();
    },
  };
}
