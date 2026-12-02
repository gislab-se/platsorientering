import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDrawnPolygon } from '../src/domain/drawnPolygon.ts';
import { mountDrawArea } from '../src/map/drawArea.ts';
import { createAreaSelection } from '../src/state/areaSelection.ts';
import { createMunicipalityStatistics } from '../src/state/municipalityStatistics.ts';

// Syntetiska testgeometrier. Inga verkliga API-geometrier eller nätverksanrop.
const polygon = points => ({ type: 'Polygon', coordinates: [points] });
const square = () => polygon([[16, 58], [17, 58], [17, 59], [16, 59], [16, 58]]);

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

function createHarness(selectDrawnArea = () => ({ ok: true }), initialGeometry = null, clearDrawnArea = () => {}) {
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
        pm: { enabled: false, options: {},
          enable(options) { this.enabled = true; this.options = options; },
          disable() { this.enabled = false; },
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
  const controller = mountDrawArea({ map, start, edit, remove, finish, cancel, status, keyboardTarget,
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
    get selected() { return selected; }, get clearCalls() { return clearCalls; } };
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

test('ritutkast bevarar kommun/P4 och endast giltig Klar rensar verklig statistikprenumeration', async () => {
  const area = createAreaSelection({
    lookup: () => assert.fail('Inget uppslag för ritning'),
    boundary: async code => ({ municipality: { kommunkod: code, kommunnamn: 'Testkommun', attribution: [] }, geometry: square() }),
  });
  let scbCalls = 0;
  const statistics = createMunicipalityStatistics(async code => { scbCalls++; return { municipalityCode: code }; });
  const tasks = [];
  area.subscribe(selection => tasks.push(statistics.updateSelection(selection)));
  await area.selectMunicipality('0380');
  await Promise.all(tasks);
  const originalArea = area.getState(), originalStatistics = statistics.getState();
  const h = createHarness(area.selectDrawnArea, null, area.clear);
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
  assert.equal(area.getState().area.selection.kind, 'drawn');
  assert.deepEqual(statistics.getState(), { status: 'idle' });
  assert.equal(scbCalls, 1);
  h.start.click();
  h.cancel.click();
  assert.equal(area.getState().area.selection.kind, 'drawn', 'Avbruten ersättning bevarar redan valt eget område');
  const beforeEdit = structuredClone(area.getState().area.geometry);
  h.edit.click();
  h.map.layer.geometry.coordinates[0][1][0] = 18;
  assert.deepEqual(area.getState().area.geometry, beforeEdit);
  assert.deepEqual(statistics.getState(), { status: 'idle' });
  h.finish.click();
  assert.equal(area.getState().area.geometry.coordinates[0][1][0], 18);
  assert.deepEqual(statistics.getState(), { status: 'idle' });
  assert.equal(scbCalls, 1, 'Redigering får inte hämta kommunstatistik');
  h.remove.click();
  assert.deepEqual(area.getState(), { status: 'idle' });
  assert.deepEqual(statistics.getState(), { status: 'idle' });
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
  assert.deepEqual(states[0], { mode: 'idle', busy: false, hasDrawnArea: false });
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
  assert.deepEqual(h.controller.getControlsState(), { mode: 'idle', busy: false, hasDrawnArea: true });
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
