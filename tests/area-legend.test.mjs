import test from 'node:test';
import assert from 'node:assert/strict';
import { mountAreaLegendLayout, renderAreaLegend } from '../src/map/areaLegend.ts';

// Liten DOM-dubbel för text/struktur; riktig Leaflet-kontroll och CSS provas i Edge.
class Element {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName;
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.attributes = {};
    this.className = '';
    this.ownText = '';
    this.hidden = false;
    this.classList = { add: name => {
      if (!this.className.split(' ').includes(name)) this.className = `${this.className} ${name}`.trim();
    } };
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; this.ownText = ''; }
  set textContent(value) { this.ownText = value; this.children = []; }
  get textContent() { return this.ownText + this.children.map(child => child.textContent).join(''); }
}
const document = { createElement: name => new Element(name, document) };
const createContainer = () => {
  const element = document.createElement('div');
  element.className = 'leaflet-control';
  return element;
};

for (const [label, state, expected] of [
  ['inga lager', { municipality: null, hasDrawnArea: false }, []],
  ['vald kommun', { municipality: { name: 'Solna', role: 'selected' }, hasDrawnArea: false }, ['Solna – vald kommun']],
  ['referens och eget område', { municipality: { name: 'Solna', role: 'reference' }, hasDrawnArea: true }, ['Solna – referens', 'Eget område']],
  ['bara eget område', { municipality: null, hasDrawnArea: true }, ['Eget område']],
  ['referens efter borttagning', { municipality: { name: 'Solna', role: 'reference' }, hasDrawnArea: false }, ['Solna – referens']],
]) {
  test(`teckenförklaring visar endast ${label}`, () => {
    const container = createContainer();
    renderAreaLegend(container, state);
    assert.equal(container.hidden, expected.length === 0);
    const rows = container.children[0]?.children ?? [];
    assert.deepEqual(rows.map(row => row.textContent), expected);
    assert.ok(container.className.includes('leaflet-control'));
    assert.equal(container.attributes.role, 'group');
    assert.equal(container.attributes['aria-label'], 'Teckenförklaring för områden');
    for (const row of rows) assert.equal(row.children[0].attributes['aria-hidden'], 'true');
  });
}

test('kommunnamn renderas som text, gammalt namn/rad försvinner och tom kontroll lämnar inget vitt kort', () => {
  const container = createContainer();
  renderAreaLegend(container, { municipality: { name: 'Solna', role: 'reference' }, hasDrawnArea: true });
  const name = '<img src=x> Älmhult & Örebro';
  renderAreaLegend(container, { municipality: { name, role: 'selected' }, hasDrawnArea: false });
  assert.equal(container.textContent, `${name} – vald kommun`);
  assert.equal(container.children[0].children.length, 1);
  assert.equal(container.children[0].children[0].children[1].tagName, 'span');
  renderAreaLegend(container, { municipality: null, hasDrawnArea: false });
  assert.equal(container.hidden, true);
  assert.equal(container.children.length, 0);
});

test('legend flyttas undan från popup, återgår vid stängning och avregistreras utan att ändra popupen', () => {
  const handlers = new Map();
  const map = {
    on(names, handler) { for (const name of names.split(' ')) handlers.set(name, handler); },
    off(names) { for (const name of names.split(' ')) handlers.delete(name); },
    getContainer: () => ({ getBoundingClientRect: () => ({ top: 0, bottom: 320 }) }),
  };
  const card = { hidden: false, style: { marginTop: '' },
    getBoundingClientRect() {
      const top = parseFloat(this.style.marginTop) || 10;
      return { left: 190, right: 330, top, bottom: top + 64, height: 64 };
    },
  };
  const popup = { options: Object.freeze({ autoPan: true }), isOpen: () => true,
    getElement: () => ({ getBoundingClientRect: () => ({ left: 30, right: 310, top: 50, bottom: 240 }) }),
  };
  const layout = mountAreaLegendLayout(map, card);
  handlers.get('popupopen')({ popup });
  assert.ok(card.getBoundingClientRect().top > 240);
  assert.ok(card.getBoundingClientRect().bottom <= 320);
  assert.deepEqual(popup.options, { autoPan: true });
  handlers.get('popupclose')();
  assert.equal(card.style.marginTop, '');
  assert.equal(card.getBoundingClientRect().top, 10);
  layout.destroy();
  assert.equal(handlers.size, 0);
});

test('dold legend eller popup utan kollision ändrar inte legendens normala placering', () => {
  const handlers = new Map();
  const map = {
    on(name, handler) { handlers.set(name, handler); }, off() {},
    getContainer: () => { throw new Error('Ingen positionsändring behövs'); },
  };
  const card = { hidden: false, style: { marginTop: '' },
    getBoundingClientRect: () => ({ left: 190, right: 330, top: 10, bottom: 74, height: 64 }),
  };
  const popup = { isOpen: () => true,
    getElement: () => ({ getBoundingClientRect: () => ({ left: 0, right: 150, top: 50, bottom: 240 }) }),
  };
  mountAreaLegendLayout(map, card);
  handlers.get('popupopen')({ popup });
  assert.equal(card.style.marginTop, '');
  card.hidden = true;
  handlers.get('popupopen')({ popup });
  assert.equal(card.style.marginTop, '');
});
