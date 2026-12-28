import assert from "node:assert/strict";
import { test } from "node:test";
import { mountLibraryCover, observeLibraryCover } from "../src/games/libraryCovers.js";
import { renderOnScroll } from "../src/games/renderOnScroll.js";

class Element extends EventTarget {
  constructor(tag, root = false) {
    super();
    this.tag = tag;
    this.root = root;
    this.nodeType = 1;
    this.children = [];
    this.dataset = {};
    this.classes = new Set();
    this.classList = { add: (name) => this.classes.add(name) };
  }

  get isConnected() {
    return this.root || Boolean(this.parentElement?.isConnected);
  }

  set innerHTML(value) {
    assert.equal(value, "");
    for (const child of [...this.children]) child.remove();
  }

  setAttribute(name, value) {
    if (name === "data-library-cover") this.dataset.libraryCover = value;
    else this[name] = value;
  }

  removeAttribute(name) {
    delete this[name];
  }

  appendChild(child) {
    this.children.push(child);
    child.parentElement = this;
  }

  prepend(...nodes) {
    this.children.unshift(...nodes);
    for (const node of nodes) node.parentElement = this;
  }

  before(...nodes) {
    const parent = this.parentElement;
    parent.children.splice(parent.children.indexOf(this), 0, ...nodes);
    for (const node of nodes) node.parentElement = parent;
  }

  remove() {
    const parent = this.parentElement;
    if (parent) parent.children.splice(parent.children.indexOf(this), 1);
    this.parentElement = null;
  }

  querySelectorAll(selector) {
    assert.equal(selector, "img[data-library-cover]");
    return this.children.flatMap((child) => [
      ...(child.tag === "img" && child.dataset.libraryCover ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  closest(selector) {
    for (let node = this; node; node = node.parentElement) {
      if (`.${node.className}` === selector) return node;
    }
    return null;
  }

  contains(element) {
    return element === this || this.children.some((node) => node.contains(element));
  }

  matches(selector) {
    assert.equal(selector, ":focus-within");
    return this.contains(document.activeElement);
  }

  focus() {
    document.activeElement = this;
  }
}

class Observer {
  static instances = [];
  targets = new Set();

  constructor(callback) {
    this.callback = callback;
    this.constructor.instances.push(this);
  }

  observe(target) {
    this.targets.add(target);
  }

  unobserve(target) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
  }

  fire(target, visible, ratio = Number(visible)) {
    this.callback([{ target, isIntersecting: visible, intersectionRatio: ratio }]);
  }
}

class MutationObserver extends Observer {
  static instances = [];
}

globalThis.document = {
  createElement: (tag) => new Element(tag),
  activeElement: null,
};
globalThis.IntersectionObserver = Observer;
globalThis.MutationObserver = MutationObserver;

function fixture() {
  const root = new Element("body", true);
  const library = new Element("section");
  const grid = new Element("div");
  root.appendChild(library);
  library.appendChild(grid);
  library.className = "steam-library-page";
  return { root, library, grid };
}

function createCard(index) {
  const card = new Element("button");
  const frame = new Element("span");
  card.appendChild(frame);
  mountLibraryCover(frame, `/cover/${index}`);
  return card;
}

test("large library defers cards, observes only new covers and loads only visible artwork", () => {
  const { grid } = fixture();
  const items = Array.from({ length: 400 }, (_, index) => index);
  const options = {
    batch: 18, root: grid, onAppend: observeLibraryCover,
    deferInitial: true, keyboardPaging: true,
  };
  renderOnScroll(grid, "all", items, createCard, options);
  const sentinel = grid.children[0];
  const pageObserver = grid.renderObserver;
  assert.equal(grid.children.length, 1);

  pageObserver.fire(sentinel, false);
  assert.equal(grid.children.length, 1);
  pageObserver.fire(sentinel, true);
  assert.equal(grid.children.length, 19);

  const coverObserver = Observer.instances.at(-1);
  const covers = [...coverObserver.targets];
  for (const img of covers) assert.equal(img.src, undefined);
  coverObserver.fire(covers[0], true, 0);
  assert.equal(covers[0].src, undefined);
  coverObserver.fire(covers[1], false);
  assert.equal(covers[1].src, undefined);
  coverObserver.fire(covers[0], true, 0.3);
  assert.equal(covers[0].src, "/cover/0");
  covers[0].dispatchEvent(new Event("load"));
  assert.ok(covers[0].classes.has("steam-library-cover-loaded"));

  coverObserver.fire(covers[1], true);
  covers[1].dispatchEvent(new Event("error"));
  assert.equal(covers[1].src, undefined);
  assert.equal(covers[1].classes.has("steam-library-cover-loaded"), false);
  assert.equal(covers[1].parentElement.children[0]["aria-hidden"], "true");

  const more = sentinel.children[0];
  more.focus();
  pageObserver.fire(sentinel, true);
  assert.equal(grid.children.length, 19);
  more.dispatchEvent(new Event("click"));
  assert.equal(grid.children.length, 37);
  assert.equal(document.activeElement, grid.children[18]);
  assert.equal(coverObserver.targets.size, 34);

  const removed = [...grid.children];
  renderOnScroll(grid, "all", items, createCard, options);
  assert.deepEqual(grid.children, removed);
  renderOnScroll(grid, "search", [201], createCard, options);
  MutationObserver.instances.at(-1).callback([{ removedNodes: removed }]);
  assert.equal(coverObserver.targets.size, 0);
  pageObserver.fire(sentinel, true);
  assert.equal(grid.children.length, 1);
  grid.renderObserver.fire(grid.children[0], true);
  assert.equal(grid.children.length, 1);
  assert.equal(grid.children[0].tag, "button");
});

test("covers without URLs retain placeholders and detaching a window cancels observation", () => {
  const { library, grid } = fixture();
  const card = createCard(0);
  grid.appendChild(card);
  observeLibraryCover(card);
  const observer = Observer.instances.at(-1);
  assert.equal(observer.targets.size, 1);
  library.remove();
  MutationObserver.instances.at(-1).callback([{ removedNodes: [library] }]);
  assert.equal(observer.targets.size, 0);
  const frame = new Element("span");
  mountLibraryCover(frame, "fas fa-gamepad");
  assert.equal(frame.children.length, 1);
  assert.equal(frame.children[0]["aria-hidden"], "true");
});

test("lack of IntersectionObserver uses native lazy images and keyboard paging", () => {
  globalThis.IntersectionObserver = undefined;
  try {
    const { grid } = fixture();
    renderOnScroll(grid, "all", [0, 1, 2], createCard, {
      batch: 2, root: grid, onAppend: observeLibraryCover,
      deferInitial: true, keyboardPaging: true,
    });
    assert.equal(grid.children.length, 3);
    const [fallback, image] = grid.children[0].children[0].children;
    assert.equal(fallback["aria-hidden"], "true");
    assert.equal(image.src, "/cover/0");
    assert.equal(image.loading, "lazy");
    grid.children[2].children[0].dispatchEvent(new Event("click"));
    assert.equal(grid.children.length, 3);
    assert.equal(document.activeElement, grid.children[2]);
  } finally {
    globalThis.IntersectionObserver = Observer;
  }
});
