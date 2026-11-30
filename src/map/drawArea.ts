import type { Map, Polygon, PM } from 'leaflet';
import type { createAreaSelection } from '../state/areaSelection.ts';
import { drawnGeometryCrs, parseDrawnPolygon } from '../domain/drawnPolygon.ts';

interface DrawAreaOptions {
  map: Map;
  start: HTMLButtonElement;
  finish: HTMLButtonElement;
  cancel: HTMLButtonElement;
  status: HTMLElement;
  selectDrawnArea: ReturnType<typeof createAreaSelection>['selectDrawnArea'];
  keyboardTarget?: Pick<Document, 'addEventListener' | 'removeEventListener'>;
}

/** Geoman äger bara utkastet. Bekräftad geometri renderas genom det gemensamma valet. */
export function mountDrawArea(options: DrawAreaOptions) {
  const { map, start, finish, cancel, status, selectDrawnArea } = options;
  const keyboardTarget = options.keyboardTarget ?? document;
  let active = false;
  let busy = false;
  let draft: Polygon | null = null;

  function render(message?: string, error = false) {
    start.disabled = active || busy;
    start.setAttribute('aria-pressed', String(active));
    finish.disabled = !active;
    cancel.disabled = !active;
    if (message !== undefined) {
      status.textContent = message;
      status.setAttribute('role', error ? 'alert' : 'status');
      status.setAttribute('aria-live', error ? 'assertive' : 'polite');
    }
  }

  function begin() {
    if (active || busy) return;
    active = true;
    map.pm.enableDraw('Polygon', {
      snappable: false, allowSelfIntersection: false, continueDrawing: false,
      tooltips: false,
      pathOptions: { color: '#17594c', weight: 3, fillColor: '#48b99a', fillOpacity: 0.2, pmIgnore: true },
    });
    render('Klicka ut minst tre hörn på kartan och tryck Klar. Tidigare val och kommunstatistik behålls tills du bekräftar. Avbryt eller Esc avbryter.');
  }

  function created(event: Parameters<PM.CreateEventHandler>[0]) {
    if (!active || event.shape !== 'Polygon') return;
    draft = event.layer as Polygon;
    draft.setStyle({ dashArray: '6 4' });
    render('Polygonen är sluten men inte bekräftad. Tryck Klar för att välja området, eller Avbryt.');
  }

  function confirm() {
    if (!active) return;
    if (!draft) map.pm.finishDraw();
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
    active = false;
    map.pm.disableDraw();
    draft.remove();
    draft = null;
    render('');
    start.focus();
  }

  function cancelDraft(restoreFocus = true) {
    if (!active) return;
    active = false;
    map.pm.disableDraw();
    draft?.remove();
    draft = null;
    render('Ritningen är avbruten. Tidigare val och statistik är oförändrade.');
    if (restoreFocus) start.focus();
  }
  const clickedCancel = () => cancelDraft();
  const escape = (event: Event) => {
    if ((event as KeyboardEvent).key !== 'Escape' || !active) return;
    event.preventDefault();
    event.stopPropagation();
    cancelDraft();
  };

  start.addEventListener('click', begin);
  finish.addEventListener('click', confirm);
  cancel.addEventListener('click', clickedCancel);
  keyboardTarget.addEventListener('keydown', escape, true);
  map.on('pm:create', created);
  render();

  return {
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
      start.removeEventListener('click', begin);
      finish.removeEventListener('click', confirm);
      cancel.removeEventListener('click', clickedCancel);
      keyboardTarget.removeEventListener('keydown', escape, true);
      map.off('pm:create', created);
    },
  };
}
