import test from 'node:test';
import assert from 'node:assert/strict';
import { createDrawnAreaHistory } from '../src/state/drawnAreaHistory.ts';

const square = (x = 16) => ({ type: 'Polygon', coordinates: [[[x, 58], [x + 1, 58], [x + 1, 59], [x, 59], [x, 58]]] });

test('historik går från inget område genom flera bekräftelser och tillbaka, med säkra ändlägen', () => {
  const h = createDrawnAreaHistory(), seen = [];
  const apply = geometry => { seen.push(geometry); return true; };
  assert.equal(h.canUndo(), false);
  assert.equal(h.canRedo(), false);
  assert.equal(h.undo(apply), false);
  h.record(square()); h.record(square(17));
  assert.equal(h.undo(apply), true);
  assert.deepEqual(seen.at(-1), square());
  assert.equal(h.undo(apply), true);
  assert.equal(seen.at(-1), null);
  assert.equal(h.undo(apply), false);
  h.redo(apply); h.redo(apply);
  assert.deepEqual(seen.at(-1), square(17));
  assert.equal(h.redo(apply), false);
});

test('borttagning kan ångras och göras om, inklusive flera null-tillstånd', () => {
  const h = createDrawnAreaHistory();
  h.record(square()); h.record(null); h.record(square(18)); h.record(null);
  const seen = [];
  const apply = geometry => { seen.push(geometry); return true; };
  h.undo(apply); assert.deepEqual(seen.at(-1), square(18));
  h.undo(apply); assert.equal(seen.at(-1), null);
  h.undo(apply); assert.deepEqual(seen.at(-1), square());
  h.redo(apply); assert.equal(seen.at(-1), null);
});

test('ny förändring rensar redo medan identisk geometri inte skapar steg eller rensar redo', () => {
  const h = createDrawnAreaHistory();
  h.record(square()); h.record(square(17));
  h.undo(() => true);
  h.record(square());
  assert.equal(h.canRedo(), true);
  h.record(square(18));
  assert.equal(h.canRedo(), false);
  let restored;
  h.undo(g => { restored = g; return true; });
  assert.deepEqual(restored, square());
});

test('sparad geometri är oberoende av både indata och utdata vid återställning', () => {
  const initial = square(), h = createDrawnAreaHistory(initial);
  initial.coordinates[0][0][0] = 90;
  h.record(null);
  h.undo(g => { g.coordinates[0][0][0] = 80; return true; });
  h.redo(() => true);
  let restored;
  h.undo(g => { restored = g; return true; });
  assert.deepEqual(restored, square());
});

test('ogiltigt record och misslyckad eller kastande återställning ändrar inte historiken', () => {
  const h = createDrawnAreaHistory();
  h.record(square());
  assert.throws(() => h.record({ type: 'Polygon', coordinates: [] }));
  assert.equal(h.undo(() => false), false);
  assert.equal(h.canRedo(), false);
  assert.throws(() => h.undo(() => { throw new Error('Avvisad'); }));
  assert.equal(h.canRedo(), false);
  let restored = 'ingen';
  h.undo(g => { restored = g; return true; });
  assert.equal(restored, null);
  assert.equal(h.canUndo(), false);
  assert.equal(h.canRedo(), true);
});
