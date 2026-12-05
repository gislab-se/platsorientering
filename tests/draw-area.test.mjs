import test from 'node:test';
import assert from 'node:assert/strict';
import { drawnGeometryCrs, parseDrawnPolygon } from '../src/domain/drawnPolygon.ts';
import { mountDrawArea } from '../src/map/drawArea.ts';
import { createAreaLayers } from '../src/map/areaLayers.ts';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { createMunicipalityStatistics } from '../src/state/municipalityStatistics.ts';

// Syntetiska testgeometrier. Inga verkliga API-geometrier eller nätverksanrop.
const polygon = points => ({ type: 'Polygon', coordinates: [points] });
const square = () => polygon([[16, 58], [17, 58], [17, 59], [16, 59], [16, 58]]);

test('områdeskontrollern fungerar utan panelknappar med toolbar-kommandon, Esc och historik', () => {
  const h = createHarness(undefined, null, undefined, false);
  let focus = 0;
  const origin = { focus: () => { focus++; } };
  h.controller.startDrawing(origin);
  h.map.stage(square()); h.controller.confirm();
  assert.deepEqual(h.selected, square());
  h.controller.startEditing(origin);
  h.map.layer.geometry.coordinates[0][1][0] = 18;
  h.controller.confirm();
  const edited = structuredClone(h.selected);
  h.controller.startMoving(origin); shiftDraft(h.map.layer);
  const escape = new Event('keydown');
  Object.defineProperty(escape, 'key', { value: 'Escape' });
  h.keyboardTarget.dispatchEvent(escape);
  assert.deepEqual(h.selected, edited);
  h.controller.removeDrawnArea(origin); assert.equal(h.selected, null);
  h.controller.undo(origin); assert.deepEqual(h.selected, edited);
  h.controller.redo(origin); assert.equal(h.selected, null);
  assert.equal(focus, 6);
  h.controller.destroy();
});

test('ritad enkel polygon: båda riktningarna, konkav form och kopierad geometri', () => {
  const shapes = [square(), polygon([...square().coordinates[0]].reverse()),
    polygon([[16, 58], [18, 58], [17, 59], [18, 60], [16, 60], [16, 58]])];
  for (const geometry of shapes) {
    const before = structuredClone(geometry);
    const result = parseDrawnPolygon(geometry);
    assert.deepEqual(result, before);
    assert.notEqual(result.coordinates[0], geometry.coordinates[0]);
    assert.deepEqual(geometry, before);
  }
});

for (const [label, geometry] of [
  ['tom polygon', { type: 'Polygon', coordinates: [] }],
  ['öppen ring', polygon([[16, 58], [17, 58], [17, 59], [16, 59]])],
  ['för få hörn', polygon([[16, 58], [17, 58], [16, 58]])],
  ['rak linje', polygon([[16, 58], [17, 59], [18, 60], [16, 58]])],
  ['upprepat hörn', polygon([[16, 58], [17, 58], [17, 59], [17, 58], [16, 59], [16, 58]])],
  ['självskärning', polygon([[16, 58], [18, 60], [16, 60], [18, 58], [16, 58]])],
  ['självberöring', polygon([[16, 58], [18, 58], [18, 60], [17, 58], [16, 60], [16, 58]])],
  ['överlappande grannkanter', polygon([[16, 58], [18, 58], [17, 58], [17, 60], [16, 60], [16, 58]])],
  ['hål', { ...square(), coordinates: [...square().coordinates, [[16.2, 58.2], [16.4, 58.2], [16.3, 58.4], [16.2, 58.2]]] }],
  ['MultiPolygon', { type: 'MultiPolygon', coordinates: [square().coordinates] }],
  ['projicerade koordinater', polygon([[500000, 6500000], [501000, 6500000], [501000, 6501000], [500000, 6500000]])],
]) {
  test(`ritad polygon avvisar ${label}`, () => assert.throws(() => parseDrawnPolygon(geometry)));
}

test('små och raka delsträckor godtas när hela polygonen är enkel och har utbredning', () => {
  for (const geometry of [
    polygon([[16, 58], [16.5, 58], [17, 58], [17, 59], [16, 59], [16, 58]]),
    polygon([[16, 58], [16.000001, 58], [16.000001, 58.000001], [16, 58]]),
  ]) assert.deepEqual(parseDrawnPolygon(geometry), geometry);
});

class Element extends EventTarget {
  disabled = false;
  textContent = '';
  attributes = {};
  focused = false;
  setAttribute(name, value) { this.attributes[name] = value; }
  focus() { this.focused = true; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
}

function createHarness(selectDrawnArea = () => ({ ok: true }), initialGeometry = null, clearDrawnArea = () => {}, withPanel = true) {
  let selected = initialGeometry;
  let clearCalls = 0;
  const handlers = new Map();
  const map = {
    popupClosures: 0,
    closePopup() { this.popupClosures++; },
    on(name, handler) { handlers.set(name, handler); },
    off(name, handler) { if (handlers.get(name) === handler) handlers.delete(name); },
    fire(name, value) { handlers.get(name)?.(value); },
    pm: {
      enabled: false, finishCalls: 0, geometry: null,
      enableDraw(shape, options) { this.enabled = true; this.shape = shape; this.options = options; },
      disableDraw() { this.enabled = false; },
      finishDraw() {
        this.finishCalls++;
        if (!this.geometry) return false;
        map.stage(this.geometry);
        this.enabled = false;
        return true;
      },
    },
    createLayer(geometry) {
      const layer = { removed: false, style: {}, geometry,
        pm: { enabled: false, dragEnabled: false, isDragging: false, options: {},
          enable(options) { this.enabled = true; this.options = options; },
          disable() { this.enabled = false; },
          setOptions(options) { this.options = options; },
          enableLayerDrag() { this.dragEnabled = true; },
          disableLayerDrag() { this.dragEnabled = false; },
          dragging() { return this.isDragging; },
        },
        setStyle(style) { this.style = style; },
        toGeoJSON() { return { type: 'Feature', geometry: this.geometry }; },
        remove() { this.removed = true; },
      };
      this.layer = layer;
      return layer;
    },
    stage(geometry) {
      const layer = this.createLayer(geometry);
      this.fire('pm:create', { shape: 'Polygon', layer });
      return layer;
    },
  };
  const start = new Element(), edit = new Element(), remove = new Element(), finish = new Element(), cancel = new Element(), status = new Element();
  const keyboardTarget = new EventTarget();
  const calls = [];
  const controller = mountDrawArea({ map, ...(withPanel ? { start, edit, remove, finish, cancel } : {}), status, keyboardTarget,
    clearDrawnArea: () => { clearCalls++; clearDrawnArea(); selected = null; },
    getDrawnGeometry: () => selected,
    createEditDraft: geometry => map.createLayer(geometry),
    selectDrawnArea: (...args) => {
      calls.push(args);
      const result = selectDrawnArea(...args);
      if (result.ok) selected = args[0];
      return result;
    },
  });
  return { map, start, edit, remove, finish, cancel, status, keyboardTarget, controller, calls,
    get selected() { return selected; }, set selected(value) { selected = value; }, get clearCalls() { return clearCalls; } };
}

test('utkast blockerar kartval och bekräftas aldrig automatiskt av pm:create', () => {
  const h = createHarness();
  assert.equal(h.finish.disabled, true);
  h.start.click();
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.map.pm.shape, 'Polygon');
  assert.equal(h.map.pm.options.allowSelfIntersection, false);
  assert.equal(h.map.pm.options.continueDrawing, false);
  h.map.stage(square());
  h.map.pm.enabled = false; // Geoman har slutit formen genom klick på första hörnet.
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.calls.length, 0);
  h.finish.click();
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.calls[0][0], square());
  assert.equal(h.calls[0][1].identifier, 'EPSG:4326');
  assert.equal(h.map.layer.removed, true);
  assert.equal(h.controller.blocksMapSelection(), false);
  assert.equal(h.start.focused, true);
  h.finish.click();
  assert.equal(h.calls.length, 1);
});

test('Klar sluter ett pågående giltigt utkast genom Geomans publika finishDraw', () => {
  const h = createHarness();
  h.start.click();
  h.map.pm.geometry = square();
  h.finish.click();
  assert.equal(h.map.pm.finishCalls, 1);
  assert.equal(h.calls.length, 1);
});

test('för få hörn bevarar ritläge och tidigare val, och kan sedan slutföras', () => {
  const h = createHarness();
  h.start.click();
  h.finish.click();
  assert.equal(h.calls.length, 0);
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.status.attributes.role, 'alert');
  h.map.pm.geometry = square();
  h.finish.click();
  assert.equal(h.calls.length, 1);
});

test('finishDraw true utan pm:create är inte ett bekräftat område och ger fel', () => {
  const h = createHarness();
  h.start.click();
  h.map.pm.finishDraw = () => true;
  h.finish.click();
  assert.equal(h.calls.length, 0);
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.status.attributes.role, 'alert');
});

test('ogiltigt slutet utkast når aldrig selectDrawnArea', () => {
  const h = createHarness();
  h.start.click();
  h.map.stage(polygon([[16, 58], [18, 60], [16, 60], [18, 58], [16, 58]]));
  h.finish.click();
  assert.equal(h.calls.length, 0);
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.match(h.status.textContent, /korsar/);
  h.cancel.click();
  assert.equal(h.map.layer.removed, true);
});

for (const action of ['button', 'Escape']) {
  test(`${action} avbryter både pågående och slutet utkast utan att ändra valet`, () => {
    for (const closed of [false, true]) {
      const h = createHarness();
      h.start.click();
      if (closed) h.map.stage(square());
      if (action === 'button') h.cancel.click();
      else {
        const event = new Event('keydown', { cancelable: true });
        Object.defineProperty(event, 'key', { value: 'Escape' });
        h.keyboardTarget.dispatchEvent(event);
        assert.equal(event.defaultPrevented, true);
      }
      assert.equal(h.calls.length, 0);
      assert.equal(h.map.pm.enabled, false);
      assert.equal(h.controller.blocksMapSelection(), false);
      assert.equal(h.start.focused, true);
      if (closed) assert.equal(h.map.layer.removed, true);
    }
  });
}

test('bekräftelsefel bevarar utkast; kommunsökning kan avbryta utkast och spärrar ny ritning under laddning', () => {
  const h = createHarness(() => ({ ok: false, message: 'Bekräftelse avvisad' }));
  h.start.click();
  h.map.stage(square());
  h.finish.click();
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.map.layer.removed, false);
  assert.equal(h.status.textContent, 'Bekräftelse avvisad');
  h.controller.setSelectionBusy(true);
  assert.equal(h.map.layer.removed, true);
  assert.equal(h.controller.blocksMapSelection(), false);
  h.start.click();
  assert.equal(h.controller.blocksMapSelection(), false);
  h.controller.setSelectionBusy(false);
  assert.match(h.status.textContent, /Välj Rita område/);
  h.start.click();
  assert.equal(h.controller.blocksMapSelection(), true);
  h.controller.destroy();
  h.start.click();
  assert.equal(h.controller.blocksMapSelection(), false);
});

test('ritutkast bevarar kommun/P4 och Klar/redigering/flytt/radering bevarar kommunstatistiken', async () => {
  const area = createAreaSelection({
    lookup: () => assert.fail('Inget uppslag för ritning'),
    boundary: async code => ({ municipality: { kommunkod: code, lanskod: '03', kommunnamn: 'Testkommun', attribution: [] }, geometry: square() }),
  });
  let scbCalls = 0;
  const statistics = createMunicipalityStatistics(async code => { scbCalls++; return { municipalityCode: code }; });
  const tasks = [];
  area.subscribe(selection => tasks.push(statistics.updateSelection(selection)));
  await area.selectMunicipality('0380');
  await Promise.all(tasks);
  const originalArea = area.getState(), originalStatistics = statistics.getState();
  const h = createHarness(area.selectDrawnArea, null, area.clearDrawnArea);
  h.start.click();
  h.finish.click();
  assert.equal(area.getState(), originalArea);
  assert.equal(statistics.getState(), originalStatistics);
  h.cancel.click();
  assert.equal(area.getState(), originalArea);
  h.start.click();
  h.map.stage(square());
  assert.equal(statistics.getState(), originalStatistics);
  h.finish.click();
  assert.equal(area.getDrawnArea().selection.kind, 'drawn');
  assert.equal(statistics.getState(), originalStatistics);
  assert.equal(scbCalls, 1);
  h.start.click();
  h.cancel.click();
  assert.equal(area.getDrawnArea().selection.kind, 'drawn', 'Avbruten ersättning bevarar redan valt eget område');
  const beforeEdit = structuredClone(area.getDrawnArea().geometry);
  h.edit.click();
  h.map.layer.geometry.coordinates[0][1][0] = 18;
  assert.deepEqual(area.getDrawnArea().geometry, beforeEdit);
  assert.equal(statistics.getState(), originalStatistics);
  h.finish.click();
  assert.equal(area.getDrawnArea().geometry.coordinates[0][1][0], 18);
  assert.equal(statistics.getState(), originalStatistics);
  assert.equal(scbCalls, 1, 'Redigering får inte hämta kommunstatistik');
  const beforeMove = structuredClone(area.getDrawnArea().geometry);
  h.controller.startMoving();
  shiftDraft(h.map.layer);
  assert.deepEqual(area.getDrawnArea().geometry, beforeMove);
  h.finish.click();
  assert.notDeepEqual(area.getDrawnArea().geometry, beforeMove);
  assert.equal(statistics.getState(), originalStatistics);
  assert.equal(scbCalls, 1, 'Flyttning får inte återställa eller hämta kommunstatistik');
  h.remove.click();
  assert.equal(area.getState(), originalArea);
  assert.equal(area.getDrawnArea(), null);
  assert.equal(statistics.getState(), originalStatistics);
  assert.equal(scbCalls, 1, 'Borttagning får inte återställa eller hämta kommunstatistik');
});

test('Ta bort är inaktivt utan eget område och under laddning, ritning och redigering', () => {
  const empty = createHarness();
  assert.equal(empty.remove.disabled, true);
  empty.remove.dispatchEvent(new Event('click'));
  assert.equal(empty.clearCalls, 0);
  const h = createHarness(undefined, square());
  assert.equal(h.remove.disabled, false);
  h.controller.setSelectionBusy(true);
  assert.equal(h.remove.disabled, true);
  h.remove.dispatchEvent(new Event('click'));
  h.controller.setSelectionBusy(false);
  h.start.click();
  assert.equal(h.remove.disabled, true);
  h.remove.dispatchEvent(new Event('click'));
  h.cancel.click();
  h.edit.click();
  assert.equal(h.remove.disabled, true);
  h.remove.dispatchEvent(new Event('click'));
  assert.equal(h.clearCalls, 0);
  h.controller.destroy();
});

test('Ta bort rensar endast aktivt eget val en gång och återför fokus till Rita område', () => {
  const original = square();
  const h = createHarness(undefined, original);
  h.remove.click();
  assert.equal(h.clearCalls, 1);
  assert.equal(h.selected, null);
  assert.deepEqual(original, square());
  assert.equal(h.edit.disabled, true);
  assert.equal(h.remove.disabled, true);
  assert.equal(h.start.disabled, false);
  assert.equal(h.start.focused, true);
  assert.equal(h.controller.blocksMapSelection(), false);
  assert.equal(h.calls.length, 0);
  assert.equal(h.status.textContent, 'Området är borttaget.');
  h.remove.dispatchEvent(new Event('click'));
  assert.equal(h.clearCalls, 1);
});

test('destroy tar bort Ta bort-knappens händelselyssnare', () => {
  const h = createHarness(undefined, square());
  h.controller.destroy();
  h.remove.click();
  assert.equal(h.clearCalls, 0);
});

test('offentliga kontrollkommandon och panelen delar en enda ritsession och notifierar samma tillstånd', () => {
  const h = createHarness();
  const states = [];
  const unsubscribe = h.controller.subscribe(state => states.push(state));
  let starts = 0, focused = 0;
  const enable = h.map.pm.enableDraw.bind(h.map.pm);
  h.map.pm.enableDraw = (...args) => { starts++; enable(...args); };
  assert.deepEqual(states[0], { mode: 'idle', busy: false, hasDrawnArea: false, canUndo: false, canRedo: false });
  h.controller.startDrawing({ focus: () => { focused++; } });
  h.controller.startDrawing();
  h.start.click();
  assert.equal(starts, 1);
  assert.equal(states.at(-1).mode, 'draw');
  h.controller.confirm();
  assert.equal(states.at(-1).mode, 'draw');
  h.controller.cancel();
  assert.equal(focused, 1);
  assert.equal(states.at(-1).mode, 'idle');
  unsubscribe();
  const count = states.length;
  h.start.click();
  assert.equal(states.length, count);
  h.controller.destroy();
});

test('redigering från toolbar kan avslutas med panelens Klar och återföra fokus till toolbar', () => {
  const h = createHarness(undefined, square());
  let focused = 0;
  h.controller.startEditing({ focus: () => { focused++; } });
  assert.equal(h.controller.getControlsState().mode, 'edit');
  h.edit.click();
  h.map.layer.geometry.coordinates[0][1][0] = 18;
  h.finish.click();
  assert.equal(h.calls.length, 1);
  assert.equal(focused, 1);
  assert.deepEqual(h.controller.getControlsState(), { mode: 'idle', busy: false, hasDrawnArea: true, canUndo: true, canRedo: false });
});

test('redigering är spärrad utan bekräftat eget område', () => {
  const h = createHarness();
  assert.equal(h.edit.disabled, true);
  h.edit.click();
  assert.equal(h.controller.blocksMapSelection(), false);
  assert.equal(h.map.layer, undefined);
});

test('redigering använder kopia med enbart flyttbara hörn och blockerar andra kartval', () => {
  const original = square();
  const h = createHarness(undefined, original);
  h.edit.click();
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.map.popupClosures, 1);
  assert.notEqual(h.map.layer.geometry.coordinates[0], original.coordinates[0]);
  assert.equal(h.map.layer.pm.enabled, true);
  const options = h.map.layer.pm.options;
  for (const option of ['snappable', 'allowSelfIntersection', 'allowRemoval', 'allowCutting', 'allowRotation', 'draggable']) {
    assert.equal(options[option], false);
  }
  assert.equal(options.hideMiddleMarkers, true);
  assert.equal(options.preventMarkerRemoval, true);
  assert.equal(options.addVertexValidation(), false);
  assert.equal(options.removeVertexValidation(), false);
  assert.equal(h.start.disabled, true);
  assert.equal(h.edit.disabled, true);
  assert.equal(h.edit.attributes['aria-pressed'], 'true');
  assert.equal(h.start.attributes['aria-pressed'], 'false');
  h.map.layer.geometry.coordinates[0][1][0] = 18;
  assert.deepEqual(original, square());
  assert.equal(h.calls.length, 0);
  h.controller.destroy();
});

test('Klar validerar och sparar redigerad kopia en gång samt städar Geoman-handtag', () => {
  const h = createHarness(undefined, square());
  h.edit.click();
  const draft = h.map.layer;
  draft.geometry.coordinates[0][1][0] = 18;
  h.finish.click();
  assert.equal(h.calls.length, 1);
  assert.equal(h.selected.coordinates[0][1][0], 18);
  assert.equal(draft.pm.enabled, false);
  assert.equal(draft.removed, true);
  assert.equal(h.controller.blocksMapSelection(), false);
  assert.equal(h.edit.focused, true);
  assert.equal(h.edit.disabled, false);
  h.finish.click();
  assert.equal(h.calls.length, 1);
});

for (const action of ['Avbryt', 'Escape']) {
  test(`${action} kastar redigeringskopian och bevarar ursprungligt område`, () => {
    const original = square();
    const h = createHarness(undefined, original);
    h.edit.click();
    const draft = h.map.layer;
    draft.geometry.coordinates[0][1][0] = 18;
    if (action === 'Avbryt') h.cancel.click();
    else {
      const event = new Event('keydown', { cancelable: true });
      Object.defineProperty(event, 'key', { value: 'Escape' });
      h.keyboardTarget.dispatchEvent(event);
      assert.equal(event.defaultPrevented, true);
    }
    assert.equal(h.selected, original);
    assert.deepEqual(original, square());
    assert.equal(h.calls.length, 0);
    assert.equal(draft.pm.enabled, false);
    assert.equal(draft.removed, true);
    assert.equal(h.controller.blocksMapSelection(), false);
    assert.equal(h.edit.focused, true);
  });
}

test('ogiltiga redigerade former bevarar tidigare val och kan rättas före Klar', () => {
  const original = square();
  const h = createHarness(undefined, original);
  h.edit.click();
  for (const invalid of [polygon([[16, 58], [18, 60], [16, 60], [18, 58], [16, 58]]),
    polygon([[16, 58], [17, 59], [18, 60], [16, 58]]), { type: 'Polygon', coordinates: [] }]) {
    h.map.layer.geometry = invalid;
    h.finish.click();
    assert.equal(h.calls.length, 0);
    assert.equal(h.selected, original);
    assert.equal(h.map.layer.removed, false);
    assert.equal(h.controller.blocksMapSelection(), true);
    assert.equal(h.status.attributes.role, 'alert');
  }
  h.map.layer.geometry = square();
  h.finish.click();
  assert.equal(h.calls.length, 1);
  assert.equal(h.controller.blocksMapSelection(), false);
});

test('nytt kommunval avbryter redigeringskopian och spärrar ny session under laddning', () => {
  const h = createHarness(undefined, square());
  h.edit.click();
  const draft = h.map.layer;
  h.controller.setSelectionBusy(true);
  assert.equal(draft.pm.enabled, false);
  assert.equal(draft.removed, true);
  assert.equal(h.calls.length, 0);
  assert.equal(h.edit.disabled, true);
  assert.equal(h.start.disabled, true);
  assert.equal(h.controller.blocksMapSelection(), false);
  h.controller.destroy();
});

test('avvisad redigeringsbekräftelse bevarar kopian och tidigare form', () => {
  const original = square();
  const h = createHarness(() => ({ ok: false, message: 'Bekräftelse avvisad' }), original);
  h.edit.click();
  h.map.layer.geometry.coordinates[0][1][0] = 18;
  h.finish.click();
  assert.equal(h.selected, original);
  assert.deepEqual(original, square());
  assert.equal(h.map.layer.removed, false);
  assert.equal(h.map.layer.pm.enabled, true);
  assert.equal(h.status.textContent, 'Bekräftelse avvisad');
  h.controller.destroy();
});

test('misslyckad Geoman-initiering lämnar originalet orört och inga aktiva sessioner', () => {
  const original = square();
  const h = createHarness(undefined, original);
  const createLayer = h.map.createLayer.bind(h.map);
  h.map.createLayer = geometry => { const layer = createLayer(geometry); delete layer.pm; return layer; };
  h.edit.click();
  assert.equal(h.map.layer.removed, true);
  assert.equal(h.selected, original);
  assert.equal(h.calls.length, 0);
  assert.equal(h.controller.blocksMapSelection(), false);
  assert.equal(h.edit.disabled, false);
  assert.equal(h.status.attributes.role, 'alert');
});

// Syntetisk flyttning för kontrollerns transaktion; verkliga Geoman-drag provas i Edge.
function shiftDraft(draft) {
  draft.geometry.coordinates[0] = draft.geometry.coordinates[0].map(([lon, lat]) => [lon + 0.1, lat + 0.2]);
}

test('Flytta område är spärrat utan eget område, under laddning och under en annan session', () => {
  const empty = createHarness();
  empty.controller.startMoving();
  assert.equal(empty.map.layer, undefined);
  const h = createHarness(undefined, square());
  h.controller.setSelectionBusy(true);
  h.controller.startMoving();
  assert.equal(h.map.layer, undefined);
  h.controller.setSelectionBusy(false);
  h.edit.click();
  const draft = h.map.layer;
  h.controller.startMoving();
  assert.equal(h.map.layer, draft);
  assert.equal(h.controller.getControlsState().mode, 'edit');
  h.controller.destroy();
});

test('Flytta område aktiverar enbart lagerdrag på kopian, stänger popup och spärrar andra åtgärder', () => {
  const original = square();
  const h = createHarness(undefined, original);
  h.controller.startMoving();
  const draft = h.map.layer;
  assert.equal(h.controller.getControlsState().mode, 'move');
  assert.equal(h.map.popupClosures, 1);
  assert.equal(draft.pm.dragEnabled, true);
  assert.equal(draft.pm.enabled, false, 'Inga hörnhandtag');
  assert.equal(draft.pm.options.draggable, true);
  assert.equal(draft.pm.options.snappable, false);
  assert.equal(h.map.pm.enabled, false, 'Inget globalt ritläge');
  assert.equal(h.controller.blocksMapSelection(), true);
  assert.equal(h.edit.attributes['aria-pressed'], 'false');
  assert.equal(h.start.attributes['aria-pressed'], 'false');
  shiftDraft(draft);
  assert.deepEqual(original, square());
  h.controller.startDrawing();
  h.controller.startEditing();
  h.controller.removeDrawnArea();
  h.map.stage(square()); // Ett orelaterat pm:create får inte ersätta flyttkopian.
  h.finish.click();
  assert.deepEqual(h.calls[0][0], draft.geometry);
  assert.equal(h.clearCalls, 0);
});

test('Klar sparar flyttad, validerad kopia en gång, städar dragläge och återför toolbar-fokus', () => {
  const h = createHarness(undefined, square());
  let focused = 0;
  h.controller.startMoving({ focus: () => { focused++; } });
  const draft = h.map.layer;
  shiftDraft(draft);
  h.finish.click();
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.calls[0][1], drawnGeometryCrs);
  assert.deepEqual(h.selected, draft.geometry);
  assert.equal(draft.pm.dragEnabled, false);
  assert.equal(draft.removed, true);
  assert.equal(focused, 1);
  assert.equal(h.controller.getControlsState().mode, 'idle');
  h.finish.click();
  assert.equal(h.calls.length, 1);
});

for (const action of ['Avbryt', 'Escape']) {
  test(`${action} kastar flyttkopian och behåller exakt tidigare geometri`, () => {
    const original = square();
    const h = createHarness(undefined, original);
    let focused = 0;
    h.controller.startMoving({ focus: () => { focused++; } });
    const draft = h.map.layer;
    shiftDraft(draft);
    if (action === 'Avbryt') h.cancel.click();
    else {
      const event = new Event('keydown', { cancelable: true });
      Object.defineProperty(event, 'key', { value: 'Escape' });
      h.keyboardTarget.dispatchEvent(event);
      assert.equal(event.defaultPrevented, true);
    }
    assert.equal(h.selected, original);
    assert.deepEqual(original, square());
    assert.equal(h.calls.length, 0);
    assert.equal(draft.pm.dragEnabled, false);
    assert.equal(draft.removed, true);
    assert.equal(focused, 1);
    assert.equal(h.controller.blocksMapSelection(), false);
  });
}

test('ogiltig flyttkopia och avvisat områdesval bevarar tidigare val och kan rättas', () => {
  let reject = true;
  const original = square();
  const h = createHarness(() => reject ? { ok: false, message: 'Avvisad flytt' } : { ok: true }, original);
  h.controller.startMoving();
  const draft = h.map.layer;
  draft.geometry = polygon([[16, 58], [18, 60], [16, 60], [18, 58], [16, 58]]);
  h.finish.click();
  assert.equal(h.calls.length, 0);
  assert.equal(h.selected, original);
  assert.equal(h.status.attributes.role, 'alert');
  draft.geometry = square();
  shiftDraft(draft);
  h.finish.click();
  assert.equal(h.selected, original);
  assert.equal(h.status.textContent, 'Avvisad flytt');
  assert.equal(draft.pm.dragEnabled, true);
  assert.equal(draft.removed, false);
  reject = false;
  h.finish.click();
  assert.deepEqual(h.selected, draft.geometry);
});

for (const action of ['kommunval', 'destroy']) {
  test(`${action} avbryter flyttkopian utan att spara eller flytta fokus`, () => {
    const h = createHarness(undefined, square());
    let focused = 0;
    h.controller.startMoving({ focus: () => { focused++; } });
    const draft = h.map.layer;
    shiftDraft(draft);
    if (action === 'kommunval') h.controller.setSelectionBusy(true);
    else h.controller.destroy();
    assert.equal(draft.pm.dragEnabled, false);
    assert.equal(draft.removed, true);
    assert.equal(h.calls.length, 0);
    assert.equal(focused, 0);
    assert.equal(h.controller.blocksMapSelection(), false);
  });
}

test('misslyckad start av lagerdrag städar kopian och lämnar originalet oförändrat', () => {
  const h = createHarness(undefined, square());
  const createLayer = h.map.createLayer.bind(h.map);
  h.map.createLayer = geometry => {
    const layer = createLayer(geometry);
    layer.pm.enableLayerDrag = () => { throw new Error('Drag kunde inte starta'); };
    return layer;
  };
  h.controller.startMoving();
  assert.equal(h.map.layer.removed, true);
  assert.equal(h.controller.getControlsState().mode, 'idle');
  assert.deepEqual(h.selected, square());
  assert.equal(h.status.attributes.role, 'alert');
});

test('Klar mitt under pågående drag sparar inte en ofärdig flytt', () => {
  const h = createHarness(undefined, square());
  h.controller.startMoving();
  const draft = h.map.layer;
  shiftDraft(draft);
  draft.pm.isDragging = true;
  h.finish.click();
  assert.equal(h.calls.length, 0);
  assert.equal(h.controller.getControlsState().mode, 'move');
  draft.pm.isDragging = false;
  h.finish.click();
  assert.equal(h.calls.length, 1);
});

test('bekräftad ritning, hörnredigering, flytt och borttagning kan ångras och göras om', () => {
  const h = createHarness();
  h.start.click(); h.map.stage(square()); h.finish.click();
  const a = structuredClone(h.selected);
  h.edit.click(); h.map.layer.geometry.coordinates[0][1][0] = 18; h.finish.click();
  const b = structuredClone(h.selected);
  h.controller.startMoving(); shiftDraft(h.map.layer); h.finish.click();
  const c = structuredClone(h.selected);
  h.remove.click(); assert.equal(h.selected, null);
  for (const expected of [c, b, a, null]) {
    h.controller.undo(); assert.deepEqual(h.selected, expected);
  }
  assert.equal(h.controller.getControlsState().canUndo, false);
  for (const expected of [a, b, c, null]) {
    h.controller.redo(); assert.deepEqual(h.selected, expected);
  }
  assert.equal(h.controller.getControlsState().canRedo, false);
});

for (const action of ['Avbryt', 'Esc', 'ogiltig', 'oförändrad']) {
  test(`${action} ändrar inte tidigare redo-historik`, () => {
    const h = createHarness(undefined, square());
    h.edit.click(); h.map.layer.geometry.coordinates[0][1][0] = 18; h.finish.click();
    const b = structuredClone(h.selected);
    h.controller.undo();
    h.edit.click();
    if (action === 'Avbryt') h.cancel.click();
    else if (action === 'Esc') {
      const event = new Event('keydown');
      Object.defineProperty(event, 'key', { value: 'Escape' });
      h.keyboardTarget.dispatchEvent(event);
    } else if (action === 'ogiltig') {
      h.map.layer.geometry = polygon([[16, 58], [18, 60], [16, 60], [18, 58], [16, 58]]);
      h.finish.click();
      assert.equal(h.controller.getControlsState().canRedo, true);
      h.cancel.click();
    } else h.finish.click();
    assert.equal(h.controller.getControlsState().canRedo, true);
    h.controller.redo(); assert.deepEqual(h.selected, b);
  });
}

test('ny bekräftad ändring rensar redo och historikkommandon är spärrade under utkast/laddning', () => {
  const h = createHarness(undefined, square());
  h.edit.click(); h.map.layer.geometry.coordinates[0][1][0] = 18; h.finish.click();
  h.controller.undo();
  const before = h.calls.length;
  h.controller.startMoving(); shiftDraft(h.map.layer);
  h.controller.undo(); h.controller.redo();
  assert.equal(h.calls.length, before);
  h.finish.click();
  assert.equal(h.controller.getControlsState().canRedo, false);
  h.controller.setSelectionBusy(true);
  h.controller.undo(); h.controller.redo();
  assert.equal(h.calls.length, before + 1);
});

test('avvisad historikåterställning bevarar positionen och kan provas igen', () => {
  let reject = false;
  const h = createHarness(() => reject ? { ok: false, message: 'Avvisad historik' } : { ok: true });
  h.start.click(); h.map.stage(square()); h.finish.click();
  h.remove.click();
  reject = true;
  h.controller.undo();
  assert.equal(h.selected, null);
  assert.equal(h.controller.getControlsState().canRedo, false);
  assert.equal(h.status.textContent, 'Avvisad historik');
  reject = false;
  h.controller.undo();
  assert.deepEqual(h.selected, square());
});

test('kommunbyte med tom polygon och aktiv Redo behåller hela framtida grenen', async () => {
  const area = createAreaSelection({ lookup: () => assert.fail('Inget uppslag'), boundary: async code => ({
    municipality: { kommunkod: code, lanskod: '03', kommunnamn: `Kommun ${code}`, attribution: [] }, geometry: square(),
  }) });
  const h = createHarness(area.selectDrawnArea, null, area.clearDrawnArea);
  area.subscribe(state => h.controller.setSelectionBusy(state.status === 'loading' || Boolean(state.pendingMunicipality)));
  area.subscribeDrawnArea(selected => { h.selected = selected?.geometry ?? null; });
  await area.selectMunicipality('0184');
  h.start.click(); h.map.stage(square()); h.finish.click();
  h.controller.undo();
  assert.equal(area.getDrawnArea(), null);
  assert.equal(h.controller.getControlsState().canRedo, true);
  for (const code of ['0380', '0184']) {
    await area.selectMunicipality(code);
    assert.equal(h.controller.getControlsState().canUndo, false, 'Inga kommunsteg i polygonhistoriken');
    assert.equal(h.controller.getControlsState().canRedo, true);
    assert.equal(area.getDrawnArea(), null);
  }
  h.controller.redo();
  assert.deepEqual(area.getDrawnArea().geometry, square());
  assert.equal(area.getState().area.selection.municipalityCode, '0184');
});

for (const fails of [false, true]) {
  for (const returnToA of [false, true]) {
    test(`kommunbyte A→B${returnToA ? '→A' : ''}, fel=${fails}: blått lager, legend, P4 och aktiv Redo bevaras`, async () => {
      let rejectBoundary = false;
      const scbCodes = [];
      const area = createAreaSelection({ lookup: () => assert.fail('Inget uppslag'), boundary: async code => {
        if (rejectBoundary) throw new Error('Syntetiskt gränsfel');
        return { municipality: { kommunkod: code, lanskod: '03', kommunnamn: `Kommun ${code}`, attribution: [] }, geometry: square() };
      } });
      const stats = createMunicipalityStatistics(async code => { scbCodes.push(code); return { municipalityCode: code }; });
      const layers = [], layerController = createAreaLayers(selected => {
        const layer = { selected, removed: false, remove() { this.removed = true; }, setStyle() {}, bringToBack() {} };
        layers.push(layer); return layer;
      });
      const tasks = [];
      const h = createHarness(area.selectDrawnArea, null, area.clearDrawnArea);
      area.subscribe(state => {
        tasks.push(stats.updateSelection(state));
        layerController.updateMunicipality(state);
        h.controller.setSelectionBusy(state.status === 'loading' || Boolean(state.pendingMunicipality), { message: state.selectionError });
      });
      area.subscribeDrawnArea(selected => {
        h.selected = selected?.geometry ?? null;
        layerController.updateDrawnArea(selected);
      });
      await area.selectMunicipality('0184'); await Promise.all(tasks);
      h.start.click(); h.map.stage(square()); h.finish.click();
      const first = structuredClone(area.getDrawnArea().geometry);
      h.controller.startMoving(); shiftDraft(h.map.layer); h.finish.click();
      const moved = structuredClone(area.getDrawnArea().geometry);
      h.controller.undo(); // Behåll både en bekräftad polygon och en aktiv Redo-gren.
      const blue = area.getDrawnArea(), blueLayer = layers.at(-1);
      const beforeControls = h.controller.getControlsState();
      assert.equal(beforeControls.canRedo, true);
      rejectBoundary = fails;
      await area.selectMunicipality('0380'); await Promise.all(tasks);
      if (returnToA) { await area.selectMunicipality('0184'); await Promise.all(tasks); }
      const code = fails || returnToA ? '0184' : '0380';
      const municipality = area.getState().area, previousStats = stats.getState(), calls = scbCodes.length;
      assert.equal(area.getDrawnArea(), blue);
      assert.equal(blueLayer.removed, false);
      assert.equal(municipality.selection.municipalityCode, code);
      assert.equal(previousStats.statistics.municipalityCode, code);
      assert.equal(h.controller.getControlsState().canRedo, true);
      assert.equal(h.controller.getControlsState().canUndo, beforeControls.canUndo);
      assert.deepEqual(layerController.getLegendState(), { municipality: { name: `Kommun ${code}`, role: 'reference' }, hasDrawnArea: true });
      h.controller.redo();
      assert.deepEqual(area.getDrawnArea().geometry, moved);
      assert.equal(area.getState().area, municipality);
      assert.equal(stats.getState(), previousStats);
      h.controller.undo();
      assert.deepEqual(area.getDrawnArea().geometry, first);
      h.controller.undo();
      assert.equal(area.getDrawnArea(), null, 'Kommunbyte får inte lägga till ett extra historiksteg');
      assert.equal(area.getState().area, municipality);
      assert.equal(stats.getState(), previousStats);
      assert.deepEqual(layerController.getLegendState(), { municipality: { name: `Kommun ${code}`, role: 'selected' }, hasDrawnArea: false });
      h.controller.redo();
      assert.deepEqual(area.getDrawnArea().geometry, first);
      h.remove.click();
      assert.equal(area.getDrawnArea(), null);
      h.controller.undo();
      assert.deepEqual(area.getDrawnArea().geometry, first);
      assert.equal(area.getState().area, municipality);
      assert.equal(stats.getState(), previousStats);
      assert.equal(scbCodes.length, calls, 'Undo/Redo/radering får aldrig hämta P4');
    });
  }
}
