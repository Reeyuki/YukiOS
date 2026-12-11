import {
  $,
  $$,
  bindEvent,
  addClass,
  removeClass,
  createElement,
} from "../../shared/domUtils.js";
import { os, StorageKeys } from "../../framework.js";

export const EXPLORER_ICON_SIZES = ["small", "medium", "large"];
export const EXPLORER_DENSITIES = ["compact", "normal", "comfortable"];

export function getExplorerPrefs() {
  const stored = os.storage.get(StorageKeys.explorerUiPrefs);
  const prefs = { density: "normal", iconSize: "medium" };
  if (stored && typeof stored === "object") {
    if (EXPLORER_DENSITIES.includes(stored.density)) {
      prefs.density = stored.density;
    }
    if (EXPLORER_ICON_SIZES.includes(stored.iconSize)) {
      prefs.iconSize = stored.iconSize;
    }
  }
  return { ...prefs };
}

export function applyExplorerPrefsToWindow(win) {
  if (!win) return;
  const prefs = getExplorerPrefs();
  if (win.dataset.density !== prefs.density) {
    win.dataset.density = prefs.density;
  }
  if (win.dataset.iconSize !== prefs.iconSize) {
    win.dataset.iconSize = prefs.iconSize;
  }
}

function applyExplorerPrefsToAllWindows() {
  $$(".explorer-window").forEach((win) => applyExplorerPrefsToWindow(win));
}

export function showExplorerToast(message, type) {
  let stack = $(".explorer-toast-stack");
  if (!stack) {
    stack = createElement("div", { className: "explorer-toast-stack" });
    document.body.appendChild(stack);
  }
  const toastEl = createElement("div", {
    className: "explorer-toast" + (type === "error" ? " error" : ""),
  });
  toastEl.textContent = message;
  stack.appendChild(toastEl);
  setTimeout(() => {
    addClass(toastEl, "leaving");
    setTimeout(() => {
      toastEl.remove();
    }, 220);
  }, 2200);
}

export function setExplorerDensity(value) {
  if (!EXPLORER_DENSITIES.includes(value)) return;
  const prefs = getExplorerPrefs();
  prefs.density = value;
  os.storage.set(StorageKeys.explorerUiPrefs, prefs);
  applyExplorerPrefsToAllWindows();
  showExplorerToast("Density: " + value);
}

export function setExplorerIconSize(value) {
  if (!EXPLORER_ICON_SIZES.includes(value)) return;
  const prefs = getExplorerPrefs();
  prefs.iconSize = value;
  os.storage.set(StorageKeys.explorerUiPrefs, prefs);
  applyExplorerPrefsToAllWindows();
  showExplorerToast("Icon size: " + value);
}

function stepExplorerIconSize(direction) {
  const prefs = getExplorerPrefs();
  const index = EXPLORER_ICON_SIZES.indexOf(prefs.iconSize);
  const nextIndex = Math.max(
    0,
    Math.min(EXPLORER_ICON_SIZES.length - 1, index + direction),
  );
  if (nextIndex !== index) {
    setExplorerIconSize(EXPLORER_ICON_SIZES[nextIndex]);
  }
}

export async function copyExplorerText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = createElement("textarea", {
      className: "explorer-copy-area",
    });
    area.value = text;
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
    return Boolean(copied);
  }
}

function selectNodeContents(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
}

function enhanceStatusItems(el) {
  if (el.dataset.copyable) return;
  el.dataset.copyable = "1";
  addClass(el, "explorer-status-items");
  el.title = "Double-click to copy";
  for (const eventName of ["mousedown", "selectstart", "dragstart"]) {
    bindEvent(el, eventName, (event) => {
      event.stopPropagation();
    });
  }
  bindEvent(el, "dblclick", async (event) => {
    event.stopPropagation();
    selectNodeContents(el);
    const text = el.textContent.replace(/\s*·\s*copied$/, "").trim();
    const copied = await copyExplorerText(text);
    if (copied) {
      addClass(el, "copied");
      setTimeout(() => {
        removeClass(el, "copied");
      }, 1400);
    } else {
      showExplorerToast("Copy failed", "error");
    }
  });
}

export function scanExplorerWindow(win) {
  if (!win) return;
  $$('[id$="-status-items"]', win).forEach((el) => enhanceStatusItems(el));
  $$(
    ".file-item-name:not([title]), .rec-search-path:not([title])",
    win,
  ).forEach((el) => {
    const text = el.textContent.trim();
    if (text) el.setAttribute("title", text);
  });
  applyExplorerPrefsToWindow(win);
}

export function bindExplorerEnhancements(win) {
  if (!win) return;
  if (win.dataset.enhancementsBound) return;
  win.dataset.enhancementsBound = "1";
  applyExplorerPrefsToWindow(win);
  scanExplorerWindow(win);
  bindEvent(
    win,
    "wheel",
    (event) => {
      if (!event.ctrlKey) return;
      const target = event.target;
      const main =
        target && typeof target.closest === "function"
          ? target.closest(".explorer-main")
          : null;
      if (!main || !win.contains(main)) return;
      event.preventDefault();
      stepExplorerIconSize(event.deltaY < 0 ? 1 : -1);
    },
    { passive: false },
  );
  let scanQueued = false;
  const observer = new MutationObserver(() => {
    if (!win.isConnected) {
      observer.disconnect();
      return;
    }
    if (scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      if (!win.isConnected) {
        observer.disconnect();
        return;
      }
      scanExplorerWindow(win);
    });
  });
  observer.observe(win, { childList: true, subtree: true });
}
