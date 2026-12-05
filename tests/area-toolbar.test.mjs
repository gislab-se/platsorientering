import test from 'node:test';
import assert from 'node:assert/strict';
import { mountAreaToolbar } from '../src/map/areaToolbar.ts';

// Geoman-/DOM-dubblar. Riktiga kontrollobjekt och tangenttryck provas separat i Edge.
class Button extends EventTarget {
  attributes = {};
  dataset = {};
  tabIndex = 0;
  focused = false;
  getBoundingClientRect() { return { top: 80, bottom: 124 }; }
  setAttribute(name, value) { this.attributes[name] = value; }
  focus() { this.focused = true; this.dispatchEvent(new Event('focus')); }
  click() { this.dispatchEvent(new Event('click')); }
  key(key) {
    const event = new Event('keydown', { cancelable: true });
    Object.defineProperties(event, { key: { value: key }, repeat: { value: false } });
    this.dispatchEvent(event);
    return event;
  }
}

function harness() {
  const buttons = new Map(), options = new Map(), calls = [], listeners = new Set();
  let state = { mode: 'idle', busy: false, hasDrawnArea: false, canUndo: false, canRedo: false }, returnFocus;
  const publish = next => { state = { ...state, ...next }; for (const listener of listeners) listener(state); };
  const container = Object.assign(new EventTarget(), { attributes: {}, classes: [], style: {}, scrollTop: 0,
    getBoundingClientRect: () => ({ top: 80, bottom: 350 }),
    classList: { add: value => container.classes.push(value) },
    setAttribute(name, value) { this.attributes[name] = value; },
    querySelector(selector) { return { closest: () => buttons.get(selector.slice('.area-tool-'.length)) }; },
  });
  const deleted = [];
  const toolbar = {
    createCustomControl(option) {
      const key = option.name.slice('area-'.length), button = new Button();
      button.addEventListener('click', () => option.onClick());
      buttons.set(key, button);
      options.set(key, option);
      return { getContainer: () => container };
    },
    getButton() { return { getContainer: () => container }; },
    changeControlOrder(order) { this.order = order; },
    setButtonDisabled(name, value) { buttons.get(name.slice('area-'.length)).setAttribute('aria-disabled', String(value)); },
    deleteControl(name) { deleted.push(name); },
  };
  const mapEvents = new Map();
  const map = { pm: { Toolbar: toolbar, addControls(option) { this.options = option; } },
    getContainer: () => ({ querySelector: selector => selector === '.leaflet-control-zoom' ? { getBoundingClientRect: () => ({ height: 64 }) } : null }),
    getSize: () => ({ x: 640, y: 600 }),
    on(name, handler) { mapEvents.set(name, handler); },
    off(name) { mapEvents.delete(name); },
  };
  const controller = {
    getControlsState: () => state,
    subscribe(listener) { listeners.add(listener); listener(state); return () => listeners.delete(listener); },
    startDrawing(focus) { calls.push('polygon'); returnFocus = focus; publish({ mode: 'draw' }); },
    startEditing(focus) { calls.push('edit'); returnFocus = focus; publish({ mode: 'edit' }); },
    startMoving(focus) { calls.push('move'); returnFocus = focus; publish({ mode: 'move' }); },
    confirm() { calls.push('finish'); publish({ mode: 'idle', hasDrawnArea: true }); returnFocus.focus(); },
    cancel() { calls.push('cancel'); publish({ mode: 'idle' }); returnFocus.focus(); },
    removeDrawnArea(focus) { calls.push('remove'); publish({ hasDrawnArea: false }); focus.focus(); },
    undo(focus) { calls.push('undo'); publish({ canUndo: false, canRedo: true }); focus.focus(); },
    redo(focus) { calls.push('redo'); publish({ canUndo: true, canRedo: false }); focus.focus(); },
  };
  const mounted = mountAreaToolbar(map, controller);
  return { map, mapEvents, toolbar, buttons, options, calls, listeners, container, deleted, publish, mounted };
}

test('permanent verktygsfält monterar endast åtta egna kontroller och inga globala lägen', () => {
  const h = harness();
  assert.deepEqual([...h.buttons.keys()], ['polygon', 'edit', 'move', 'undo', 'redo', 'finish', 'cancel', 'remove']);
  assert.equal(h.map.pm.options.position, 'topleft');
  for (const key of ['drawControls', 'editControls', 'optionsControls', 'drawPolygon', 'editMode', 'dragMode', 'removalMode']) {
    assert.equal(h.map.pm.options[key], false);
  }
  assert.equal(h.container.attributes.role, 'toolbar');
  assert.equal(h.container.attributes['aria-orientation'], 'vertical');
  assert.equal(h.container.attributes['aria-label'], 'Verktyg för eget område');
  for (const [key, button] of h.buttons) {
    assert.ok(button.attributes['aria-label']);
    assert.equal(button.attributes['aria-controls'], 'map');
    assert.equal(h.options.get(key).toggle, false);
    assert.equal(h.options.get(key).disableOtherButtons, false);
  }
  assert.deepEqual(h.calls, []);
});

test('kontroller följer kommunval, eget område, laddning och sessioner från samma prenumeration', () => {
  const h = harness();
  assert.equal(h.buttons.get('polygon').tabIndex, 0);
  for (const key of ['edit', 'move', 'undo', 'redo', 'finish', 'cancel', 'remove']) {
    assert.equal(h.buttons.get(key).attributes['aria-disabled'], 'true');
    assert.equal(h.buttons.get(key).tabIndex, -1);
    h.buttons.get(key).click();
  }
  assert.deepEqual(h.calls, []);
  h.publish({ hasDrawnArea: true });
  assert.equal(h.buttons.get('edit').attributes['aria-disabled'], 'false');
  assert.equal(h.buttons.get('remove').attributes['aria-disabled'], 'false');
  h.publish({ busy: true });
  for (const button of h.buttons.values()) { button.click(); assert.equal(button.tabIndex, -1); }
  assert.deepEqual(h.calls, []);
  h.publish({ busy: false, mode: 'edit' });
  assert.equal(h.buttons.get('edit').attributes['aria-pressed'], 'true');
  assert.equal(h.buttons.get('polygon').attributes['aria-pressed'], 'false');
  assert.equal(h.buttons.get('finish').attributes['aria-disabled'], 'false');
  assert.equal(h.buttons.get('remove').attributes['aria-disabled'], 'true');
});

test('toolbar skickar exakt samma kommandon och kan inte starta parallella sessioner', () => {
  const h = harness();
  h.buttons.get('polygon').click();
  assert.equal(h.buttons.get('finish').focused, true);
  h.buttons.get('polygon').click();
  h.buttons.get('edit').click();
  h.buttons.get('remove').click();
  assert.deepEqual(h.calls, ['polygon']);
  h.buttons.get('finish').click();
  assert.equal(h.buttons.get('polygon').focused, true);
  h.buttons.get('edit').click();
  h.buttons.get('cancel').click();
  assert.equal(h.buttons.get('edit').focused, true);
  h.buttons.get('remove').click();
  assert.deepEqual(h.calls, ['polygon', 'finish', 'edit', 'cancel', 'remove']);
  assert.equal(h.buttons.get('remove').attributes['aria-disabled'], 'true');
});

test('piltangenter och Home/End hoppar över inaktiva kontroller; Enter och Space aktiverar en gång', () => {
  const h = harness();
  h.publish({ hasDrawnArea: true });
  assert.equal(h.buttons.get('polygon').key('ArrowDown').defaultPrevented, true);
  assert.equal(h.buttons.get('edit').focused, true);
  h.buttons.get('edit').key('End');
  assert.equal(h.buttons.get('remove').focused, true);
  h.buttons.get('remove').key('Home');
  assert.equal(h.buttons.get('polygon').tabIndex, 0);
  h.buttons.get('polygon').key('Enter');
  h.buttons.get('finish').key('ArrowDown');
  assert.equal(h.buttons.get('cancel').tabIndex, 0);
  h.buttons.get('cancel').key(' ');
  assert.deepEqual(h.calls, ['polygon', 'cancel']);
});

test('destroy städar egna kontroller, tangentlyssnare och prenumeration utan kartlägesändring', () => {
  const h = harness();
  h.mounted.destroy();
  h.mounted.destroy();
  assert.equal(h.listeners.size, 0);
  assert.deepEqual(h.deleted, ['area-polygon', 'area-edit', 'area-move', 'area-undo', 'area-redo', 'area-finish', 'area-cancel', 'area-remove']);
  h.buttons.get('polygon').click();
  assert.equal(h.buttons.get('polygon').key('Enter').defaultPrevented, false);
  assert.deepEqual(h.calls, []);
});

test('Flytta område delar session, aktivstatus, tangentbordsordning och Klar/Avbryt-fokus', () => {
  const h = harness();
  h.publish({ hasDrawnArea: true });
  h.buttons.get('edit').key('ArrowDown');
  assert.equal(h.buttons.get('move').tabIndex, 0);
  h.buttons.get('move').key('Enter');
  assert.equal(h.buttons.get('move').attributes['aria-pressed'], 'true');
  assert.equal(h.buttons.get('edit').attributes['aria-pressed'], 'false');
  assert.equal(h.buttons.get('finish').focused, true);
  h.buttons.get('polygon').click();
  h.buttons.get('edit').click();
  h.buttons.get('remove').click();
  assert.deepEqual(h.calls, ['move']);
  h.buttons.get('cancel').click();
  assert.equal(h.buttons.get('move').tabIndex, 0);
  h.buttons.get('move').key(' ');
  h.buttons.get('finish').click();
  assert.deepEqual(h.calls, ['move', 'cancel', 'move', 'finish']);
  assert.equal(h.buttons.get('move').tabIndex, 0);
  assert.equal(h.buttons.get('move').attributes['aria-pressed'], 'false');
});

test('Ångra/Gör om fungerar med Enter/Space utan polygon och spärras under alla sessioner/laddning', () => {
  const h = harness();
  h.publish({ canUndo: true, hasDrawnArea: false });
  h.buttons.get('undo').key('Enter');
  assert.deepEqual(h.calls, ['undo']);
  assert.equal(h.buttons.get('redo').tabIndex, 0, 'Fokus väljer Gör om när sista Ångra inaktiveras');
  h.buttons.get('redo').key(' ');
  assert.deepEqual(h.calls, ['undo', 'redo']);
  assert.equal(h.buttons.get('undo').tabIndex, 0);
  for (const mode of ['draw', 'edit', 'move']) {
    h.publish({ mode, canUndo: true, canRedo: true });
    h.buttons.get('undo').click(); h.buttons.get('redo').click();
  }
  h.publish({ mode: 'idle', busy: true });
  h.buttons.get('undo').click(); h.buttons.get('redo').click();
  assert.deepEqual(h.calls, ['undo', 'redo']);
});

test('toolbar begränsar höjden, skrollar till tangentbordsfokus och stoppar hjul/touch från kartan', () => {
  const h = harness();
  assert.equal(h.container.style.maxHeight, '510px');
  h.map.getContainer = () => ({ querySelector: selector => ({ getBoundingClientRect: () => ({ height: selector === '.leaflet-control-zoom' ? 64 : 48 }) }) });
  h.mapEvents.get('resize layeradd layerremove')();
  assert.equal(h.container.style.maxHeight, '462px', 'Radbruten attribution får inte täcka sista verktyget');
  h.buttons.get('remove').getBoundingClientRect = () => ({ top: 350, bottom: 394 });
  h.buttons.get('remove').focus();
  assert.equal(h.container.scrollTop, 44);
  for (const name of ['wheel', 'touchmove']) {
    let stopped = false;
    const event = new Event(name);
    event.stopPropagation = () => { stopped = true; };
    h.container.dispatchEvent(event);
    assert.equal(stopped, true);
  }
  h.mounted.destroy();
  const event = new Event('wheel');
  event.stopPropagation = () => assert.fail('Lyssnaren ska vara borttagen');
  h.container.dispatchEvent(event);
});

test('toolbar är alltid vertikal vid storleksbyte och behåller skrollposition utan GIS-kommandon', () => {
  const h = harness();
  for (const size of [{ x: 270, y: 360 }, { x: 600, y: 360 }, { x: 600, y: 600 }]) {
    h.map.getSize = () => size;
    h.container.scrollTop = 42;
    h.mapEvents.get('resize layeradd layerremove')();
    assert.equal(h.container.attributes['aria-orientation'], 'vertical');
    assert.equal(h.container.style.gridTemplateColumns, undefined);
    assert.equal(h.container.style.width, undefined);
    assert.equal(h.container.style.marginTop, undefined);
    assert.equal(h.container.scrollTop, 42);
  }
  assert.deepEqual(h.calls, []);
});

test('mobilbredd behåller vertikal tangentbordsnavigering och en enda tabbpunkt', () => {
  const h = harness();
  h.map.getSize = () => ({ x: 270, y: 360 });
  h.mapEvents.get('resize layeradd layerremove')();
  h.publish({ hasDrawnArea: true });
  assert.equal(h.buttons.get('polygon').key('ArrowRight').defaultPrevented, false);
  h.buttons.get('polygon').key('ArrowDown');
  assert.equal(h.buttons.get('edit').tabIndex, 0);
  h.buttons.get('edit').key('ArrowUp');
  assert.equal(h.buttons.get('polygon').tabIndex, 0);
  assert.equal([...h.buttons.values()].filter(button => button.tabIndex === 0).length, 1);
  assert.deepEqual(h.calls, []);
});
