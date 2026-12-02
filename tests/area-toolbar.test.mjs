import test from 'node:test';
import assert from 'node:assert/strict';
import { mountAreaToolbar } from '../src/map/areaToolbar.ts';

// Geoman-/DOM-dubblar. Riktiga kontrollobjekt och tangenttryck provas separat i Edge.
class Button extends EventTarget {
  attributes = {};
  dataset = {};
  tabIndex = 0;
  focused = false;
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
  let state = { mode: 'idle', busy: false, hasDrawnArea: false }, returnFocus;
  const publish = next => { state = { ...state, ...next }; for (const listener of listeners) listener(state); };
  const container = { attributes: {}, classes: [],
    classList: { add: value => container.classes.push(value) },
    setAttribute(name, value) { this.attributes[name] = value; },
    querySelector(selector) { return { closest: () => buttons.get(selector.slice('.area-tool-'.length)) }; },
  };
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
  const map = { pm: { Toolbar: toolbar, addControls(option) { this.options = option; } } };
  const controller = {
    getControlsState: () => state,
    subscribe(listener) { listeners.add(listener); listener(state); return () => listeners.delete(listener); },
    startDrawing(focus) { calls.push('polygon'); returnFocus = focus; publish({ mode: 'draw' }); },
    startEditing(focus) { calls.push('edit'); returnFocus = focus; publish({ mode: 'edit' }); },
    confirm() { calls.push('finish'); publish({ mode: 'idle', hasDrawnArea: true }); returnFocus.focus(); },
    cancel() { calls.push('cancel'); publish({ mode: 'idle' }); returnFocus.focus(); },
    removeDrawnArea(focus) { calls.push('remove'); publish({ hasDrawnArea: false }); focus.focus(); },
  };
  const mounted = mountAreaToolbar(map, controller);
  return { map, toolbar, buttons, options, calls, listeners, container, deleted, publish, mounted };
}

test('permanent verktygsfält monterar endast fem egna kontroller och inga globala lägen', () => {
  const h = harness();
  assert.deepEqual([...h.buttons.keys()], ['polygon', 'edit', 'finish', 'cancel', 'remove']);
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
  for (const key of ['edit', 'finish', 'cancel', 'remove']) {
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
  assert.deepEqual(h.deleted, ['area-polygon', 'area-edit', 'area-finish', 'area-cancel', 'area-remove']);
  h.buttons.get('polygon').click();
  assert.equal(h.buttons.get('polygon').key('Enter').defaultPrevented, false);
  assert.deepEqual(h.calls, []);
});
