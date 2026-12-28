import assert from "node:assert/strict";
import test from "node:test";
import {
  catalogRenderBudget,
  isPotatoMode,
  prefersPotatoDevice,
  resolvePerformanceMode,
  validPerformancePreference,
} from "../src/shared/performanceProfile.js";
import { renderOnScroll } from "../src/games/renderOnScroll.js";

test("only credible hardware signals trigger automatic Potato mode", () => {
  const weakProfiles = [
    { userAgent: "Mozilla/5.0 (X11; CrOS x86_64 14000)", hardwareConcurrency: 4 },
    { userAgentData: { platform: "Chrome OS" }, deviceMemory: 4 },
    { deviceMemory: 2 },
    { hardwareConcurrency: 4, deviceMemory: 4 },
  ];
  const balancedProfiles = [
    {},
    { hardwareConcurrency: 8, deviceMemory: 8 },
    { userAgentData: { platform: "Chrome OS" }, hardwareConcurrency: 8, deviceMemory: 8 },
    { hardwareConcurrency: 4 },
    { hardwareConcurrency: 0, deviceMemory: -1 },
  ];
  weakProfiles.forEach((profile) => assert.equal(prefersPotatoDevice(profile), true));
  balancedProfiles.forEach((profile) => assert.equal(prefersPotatoDevice(profile), false));
});

test("manual choices override hardware detection without affecting automatic defaults", () => {
  assert.equal(resolvePerformanceMode("auto", true, false), "potato");
  assert.equal(resolvePerformanceMode("auto", false, false), "balanced");
  for (const mode of ["high", "balanced", "potato", "performance"]) {
    assert.equal(validPerformancePreference(mode), true);
    assert.equal(resolvePerformanceMode(mode, true, false), mode);
    assert.equal(resolvePerformanceMode(mode, false, false), mode);
  }
  assert.equal(validPerformancePreference("turbo"), false);
  assert.equal(validPerformancePreference(null), false);
});

test("battery saver temporarily lowers a richer profile and preserves Performance", () => {
  assert.equal(resolvePerformanceMode("high", false, true), "potato");
  assert.equal(resolvePerformanceMode("high", false, false), "high");
  assert.equal(resolvePerformanceMode("performance", true, true), "performance");
});

test("catalog budgets shrink without skipping a batch", () => {
  assert.deepEqual(catalogRenderBudget(30, false), { count: 30, margin: "400px" });
  assert.deepEqual(catalogRenderBudget(30, true), { count: 15, margin: "96px" });
  assert.equal(catalogRenderBudget(1, true).count, 1);
  assert.equal(isPotatoMode({ dataset: { performance: "potato" } }), true);
  assert.equal(isPotatoMode({ dataset: { performance: "high" } }), false);
});

test("scrolling appends only the current mode budget and can reveal the selected card", () => {
  const previousDocument = globalThis.document;
  const previousObserver = globalThis.IntersectionObserver;
  const batches = [];
  const root = {};
  const items = Array.from({ length: 100 }, (unused, index) => index);
  const host = {
    rows: [],
    set innerHTML(value) { this.rows = []; },
    appendChild(node) { this.rows.push(node); },
  };

  globalThis.document = {
    documentElement: { dataset: { performance: "potato" } },
    createElement() {
      return {
        before(...rows) { host.rows.splice(host.rows.indexOf(this), 0, ...rows); },
        remove() { host.rows.splice(host.rows.indexOf(this), 1); },
      };
    },
  };

  globalThis.IntersectionObserver = class {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
    }
    observe(node) { this.node = node; }
    unobserve() {}
    disconnect() { this.disconnected = true; }
    crossMargin() { this.callback([{ isIntersecting: true }]); }
  };

  try {
    renderOnScroll(host, "catalog", items, (value) => value, {
      batch: 30,
      root,
      onAppend: (container) => batches.push(container.rows.length - 1),
    });
    const observer = host.renderObserver;
    assert.equal(observer.options.rootMargin, "96px");
    assert.deepEqual(batches, [15]);
    observer.crossMargin();
    assert.deepEqual(batches, [15, 30]);
    globalThis.document.documentElement.dataset.performance = "high";
    observer.crossMargin();
    assert.deepEqual(batches, [15, 30, 60]);
    host.renderThrough(78);
    assert.deepEqual(batches, [15, 30, 60, 79]);
    observer.crossMargin();
    assert.deepEqual(host.rows, items);
    assert.equal(observer.disconnected, true);
  } finally {
    globalThis.document = previousDocument;
    globalThis.IntersectionObserver = previousObserver;
  }
});
