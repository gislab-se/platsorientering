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

function createHarness(selectDrawnArea = () => ({ ok: true })) {
  const handlers = new Map();
  const map = {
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
    stage(geometry) {
      const layer = { removed: false, style: {},
        setStyle(style) { this.style = style; },
        toGeoJSON() { return { type: 'Feature', geometry }; },
        remove() { this.removed = true; },
      };
      this.layer = layer;
      this.fire('pm:create', { shape: 'Polygon', layer });
      return layer;
    },
  };
  const start = new Element(), finish = new Element(), cancel = new Element(), status = new Element();
  const keyboardTarget = new EventTarget();
  const calls = [];
  const controller = mountDrawArea({ map, start, finish, cancel, status, keyboardTarget,
    selectDrawnArea: (...args) => { calls.push(args); return selectDrawnArea(...args); },
  });
  return { map, start, finish, cancel, status, keyboardTarget, controller, calls };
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
  const h = createHarness(area.selectDrawnArea);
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
});
