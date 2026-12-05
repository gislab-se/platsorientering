import type { Map, Polygon, PM } from 'leaflet';
import type { createAreaSelection } from '../state/areaSelection.ts';
import { drawnGeometryCrs, parseDrawnPolygon } from '../domain/drawnPolygon.ts';
import type { Wgs84AreaGeometry } from '../domain/contracts.ts';
import { createDrawnAreaHistory } from '../state/drawnAreaHistory.ts';
import type { DrawnAreaSnapshot } from '../state/drawnAreaHistory.ts';

export interface AreaControlsState {
  mode: 'idle' | 'draw' | 'edit' | 'move';
  busy: boolean;
  hasDrawnArea: boolean;
  canUndo: boolean;
  canRedo: boolean;
}
type FocusTarget = Pick<HTMLElement, 'focus'>;

interface DrawAreaOptions {
  map: Map;
  start?: HTMLButtonElement;
  edit?: HTMLButtonElement;
  remove?: HTMLButtonElement;
  finish?: HTMLButtonElement;
  cancel?: HTMLButtonElement;
  status: HTMLElement;
  selectDrawnArea: ReturnType<typeof createAreaSelection>['selectDrawnArea'];
  getDrawnGeometry: () => Wgs84AreaGeometry | null;
  createEditDraft: (geometry: Wgs84AreaGeometry) => Polygon;
  clearDrawnArea: () => void;
  keyboardTarget?: Pick<Document, 'addEventListener' | 'removeEventListener'>;
}

/** Geoman äger bara utkastet. Bekräftad geometri har en egen valkanal och historik. */
export function mountDrawArea(options: DrawAreaOptions) {
  const { map, start, edit, remove, finish, cancel, status, selectDrawnArea, getDrawnGeometry, createEditDraft, clearDrawnArea } = options;
  const keyboardTarget = options.keyboardTarget ?? document;
  const history = createDrawnAreaHistory(getDrawnGeometry());
  const defaultFocus: FocusTarget = start ?? status;
  let mode: AreaControlsState['mode'] = 'idle';
  let busy = false;
  let draft: Polygon | null = null;
  let returnFocus: FocusTarget = defaultFocus;
  const listeners = new Set<(state: AreaControlsState) => void>();

  const getControlsState = (): AreaControlsState => ({
    mode,
    busy, hasDrawnArea: Boolean(getDrawnGeometry()),
    canUndo: history.canUndo(), canRedo: history.canRedo(),
  });

  function render(message?: string, error = false) {
    const active = mode !== 'idle';
    if (start) {
      start.disabled = active || busy;
      start.setAttribute('aria-pressed', String(mode === 'draw'));
    }
    if (edit) {
      edit.disabled = active || busy || !getDrawnGeometry();
      edit.setAttribute('aria-pressed', String(mode === 'edit'));
    }
    if (remove) remove.disabled = active || busy || !getDrawnGeometry();
    if (finish) finish.disabled = !active;
    if (cancel) cancel.disabled = !active;
    if (message !== undefined) {
      status.textContent = message;
      status.setAttribute('role', error ? 'alert' : 'status');
      status.setAttribute('aria-live', error ? 'assertive' : 'polite');
    }
    const state = getControlsState();
    for (const listener of listeners) listener(state);
  }

  function begin(focusTarget: FocusTarget = defaultFocus) {
    if (mode !== 'idle' || busy) return;
    returnFocus = focusTarget;
    mode = 'draw';
    map.pm.enableDraw('Polygon', {
      snappable: false, allowSelfIntersection: false, continueDrawing: false,
      tooltips: false,
      pathOptions: { color: '#17594c', weight: 3, fillColor: '#48b99a', fillOpacity: 0.2, pmIgnore: true },
    });
    render('Klicka ut minst tre hörn på kartan och tryck Klar. Tidigare val och kommunstatistik behålls tills du bekräftar. Avbryt eller Esc avbryter.');
  }

  function beginTransform(transform: 'edit' | 'move', focusTarget: FocusTarget) {
    if (mode !== 'idle' || busy) return;
    const geometry = getDrawnGeometry();
    if (!geometry) return;
    returnFocus = focusTarget;
    try {
      const copy = parseDrawnPolygon(geometry);
      mode = transform;
      map.closePopup();
      draft = createEditDraft(copy);
      if (!draft.pm) throw new Error('Geoman kunde inte anslutas till redigeringskopian.');
      const settings = {
        snappable: false, allowSelfIntersection: false,
        hideMiddleMarkers: true, preventMarkerRemoval: true,
        addVertexValidation: () => false, removeVertexValidation: () => false,
        allowRemoval: false, allowCutting: false, allowRotation: false, draggable: false,
      };
      if (transform === 'move') {
        draft.pm.setOptions({ ...settings, draggable: true });
        draft.pm.enableLayerDrag();
      } else draft.pm.enable(settings);
      render(transform === 'move'
        ? 'Dra den blå kopian för att flytta hela området och tryck Klar. Avbryt eller Esc behåller den tidigare platsen.'
        : 'Flytta polygonens hörn och tryck Klar. Avbryt eller Esc behåller den tidigare formen.');
    } catch (error) {
      disableDraft();
      draft?.remove();
      draft = null;
      mode = 'idle';
      render(error instanceof Error ? error.message : 'Redigeringen kunde inte starta.', true);
    }
  }

  const beginEdit = (focusTarget: FocusTarget = edit ?? defaultFocus) => beginTransform('edit', focusTarget);
  const beginMove = (focusTarget: FocusTarget = edit ?? defaultFocus) => beginTransform('move', focusTarget);

  function disableDraft() {
    if (mode === 'move') draft?.pm?.disableLayerDrag();
    else if (mode === 'edit') draft?.pm?.disable();
    else if (mode === 'draw') map.pm.disableDraw();
  }

  function created(event: Parameters<PM.CreateEventHandler>[0]) {
    if (mode !== 'draw' || event.shape !== 'Polygon') return;
    draft = event.layer as Polygon;
    draft.setStyle({ dashArray: '6 4' });
    render('Polygonen är sluten men inte bekräftad. Tryck Klar för att välja området, eller Avbryt.');
  }

  function confirm() {
    if (mode === 'idle') return;
    if (mode === 'move' && draft?.pm?.dragging()) {
      render('Släpp området innan du bekräftar med Klar.', true);
      return;
    }
    if (!draft && mode === 'draw') map.pm.finishDraw();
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
      history.record(geometry);
    } catch (error) {
      render(`${error instanceof Error ? error.message : 'Ogiltig polygon.'} Avbryt och rita på nytt.`, true);
      return;
    }
    const trigger = returnFocus;
    disableDraft();
    draft.remove();
    draft = null;
    mode = 'idle';
    render('');
    trigger.focus();
  }

  function cancelDraft(restoreFocus = true) {
    if (mode === 'idle') return;
    const trigger = returnFocus;
    const message = mode === 'move' ? 'Flyttningen är avbruten. Tidigare plats är oförändrad.'
      : mode === 'edit' ? 'Redigeringen är avbruten. Tidigare form är oförändrad.'
      : 'Ritningen är avbruten. Tidigare val och statistik är oförändrade.';
    disableDraft();
    mode = 'idle';
    draft?.remove();
    draft = null;
    render(message);
    if (restoreFocus) trigger.focus();
  }
  const clickedCancel = () => cancelDraft();
  const removeDrawnArea = (focusTarget: FocusTarget = defaultFocus) => {
    if (mode !== 'idle' || busy || !getDrawnGeometry()) return;
    clearDrawnArea();
    history.record(null);
    render('Området är borttaget.');
    focusTarget.focus();
  };
  function restoreHistory(direction: 'undo' | 'redo', focusTarget: FocusTarget = defaultFocus) {
    if (mode !== 'idle' || busy) return;
    try {
      const restored = history[direction]((geometry: DrawnAreaSnapshot) => {
        if (geometry === null) clearDrawnArea();
        else {
          const result = selectDrawnArea(parseDrawnPolygon(geometry), drawnGeometryCrs);
          if (!result.ok) { render(result.message, true); return false; }
        }
        return true;
      });
      if (!restored) return;
      render(direction === 'undo' ? 'Senaste områdesändringen är ångrad.' : 'Områdesändringen är återställd.');
      focusTarget.focus();
    } catch (error) {
      render(error instanceof Error ? error.message : 'Områdesändringen kunde inte återställas.', true);
    }
  }
  const clickedStart = () => begin();
  const clickedEdit = () => beginEdit();
  const clickedRemove = () => removeDrawnArea();
  const escape = (event: Event) => {
    if ((event as KeyboardEvent).key !== 'Escape' || mode === 'idle') return;
    event.preventDefault();
    event.stopPropagation();
    cancelDraft();
  };

  start?.addEventListener('click', clickedStart);
  edit?.addEventListener('click', clickedEdit);
  remove?.addEventListener('click', clickedRemove);
  finish?.addEventListener('click', confirm);
  cancel?.addEventListener('click', clickedCancel);
  keyboardTarget.addEventListener('keydown', escape, true);
  map.on('pm:create', created);
  render();

  return {
    startDrawing: begin,
    startEditing: beginEdit,
    startMoving: beginMove,
    confirm,
    cancel: () => cancelDraft(),
    removeDrawnArea,
    undo: (focusTarget?: FocusTarget) => restoreHistory('undo', focusTarget),
    redo: (focusTarget?: FocusTarget) => restoreHistory('redo', focusTarget),
    getControlsState,
    subscribe(listener: (state: AreaControlsState) => void) {
      listeners.add(listener);
      listener(getControlsState());
      return () => { listeners.delete(listener); };
    },
    // Även ett slutet utkast spärrar kartval tills Klar/Avbryt har aktiverats.
    blocksMapSelection: () => mode !== 'idle',
    setSelectionBusy(value: boolean, selection: { message?: string } = {}) {
      const wasBusy = busy;
      // Kommunval påverkar bara sessionsspärren, aldrig polygonhistoriken.
      if (value) cancelDraft(false);
      busy = value;
      render(selection.message ?? (value ? 'Vänta tills kommunvalet är klart innan du ritar.'
        : wasBusy ? 'Välj Rita område för att börja ett nytt utkast.' : undefined), Boolean(selection.message));
    },
    destroy() {
      cancelDraft(false);
      start?.removeEventListener('click', clickedStart);
      edit?.removeEventListener('click', clickedEdit);
      remove?.removeEventListener('click', clickedRemove);
      finish?.removeEventListener('click', confirm);
      cancel?.removeEventListener('click', clickedCancel);
      keyboardTarget.removeEventListener('keydown', escape, true);
      map.off('pm:create', created);
      listeners.clear();
    },
  };
}
