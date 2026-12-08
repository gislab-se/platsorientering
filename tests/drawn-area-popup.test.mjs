import test from 'node:test';
import assert from 'node:assert/strict';
import { mountDrawnAreaPopup } from '../src/map/drawnAreaPopup.ts';

// Händelsedubblar utan DOM, Leaflet-runtime, API-anrop eller statistikändringar.
function emitter() {
  const handlers = new Map();
  return {
    on(name, handler) { handlers.set(name, handler); },
    off(name, handler) { if (handlers.get(name) === handler) handlers.delete(name); },
    fire(name, event) { handlers.get(name)?.(event); },
  };
}

function harness() {
  const map = emitter(), layer = emitter(), keyboardTarget = new EventTarget();
  let drawing = false, stopped = 0;
  const popup = {
    opened: false, position: null, removals: 0,
    setLatLng(position) { this.position = position; return this; },
    openOn(target) { assert.equal(target, map); this.opened = true; return this; },
    remove() { this.opened = false; this.removals++; },
    isOpen() { return this.opened; },
    getElement() { return undefined; },
  };
  const controller = mountDrawnAreaPopup({ map, layer, popup, keyboardTarget,
    isDrawing: () => drawing, stopPropagation: () => { stopped++; },
  });
  const click = () => layer.fire('click', { latlng: { lat: 59, lng: 17 } });
  const escape = () => {
    const event = new Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value: 'Escape' });
    keyboardTarget.dispatchEvent(event);
    return event;
  };
  return { map, layer, popup, click, escape, controller,
    setDrawing(value) { drawing = value; }, get stopped() { return stopped; } };
}

test('polygonklick öppnar information på klickpositionen och stoppar kommunval', () => {
  const h = harness();
  h.click();
  assert.equal(h.popup.opened, true);
  assert.deepEqual(h.popup.position, { lat: 59, lng: 17 });
  assert.equal(h.stopped, 1);
  h.controller.destroy();
});

test('ritklick över tidigare polygon passerar till kartan utan popup', () => {
  const h = harness();
  h.setDrawing(true);
  h.click();
  assert.equal(h.stopped, 0);
  assert.equal(h.popup.opened, false);
  h.controller.destroy();
});

test('ny ritning stänger informationen och Avbryt tillåter nästa informationsklick', () => {
  const h = harness();
  h.click();
  h.setDrawing(true);
  h.map.fire('pm:drawstart');
  assert.equal(h.popup.opened, false);
  h.setDrawing(false);
  h.click();
  assert.equal(h.popup.opened, true);
  h.controller.destroy();
});

test('Esc stänger en öppen popup och lämnar Esc till ritningen under en ritsession', () => {
  const h = harness();
  assert.equal(h.escape().defaultPrevented, false);
  h.click();
  assert.equal(h.escape().defaultPrevented, true);
  assert.equal(h.popup.opened, false);
  h.setDrawing(true);
  assert.equal(h.escape().defaultPrevented, false);
  h.controller.destroy();
});

test('områdesbyte tar bort popup och alla gamla händelselyssnare', () => {
  const h = harness();
  h.click();
  h.layer.fire('remove');
  assert.equal(h.popup.opened, false);
  const removals = h.popup.removals;
  h.click();
  h.map.fire('pm:drawstart');
  assert.equal(h.escape().defaultPrevented, false);
  h.controller.destroy();
  assert.equal(h.popup.opened, false);
  assert.equal(h.stopped, 1);
  assert.equal(h.popup.removals, removals);
});
