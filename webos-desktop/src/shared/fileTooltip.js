import { fileKindFromName, getExt } from "../fileDisplay.js";
import { formatSize } from "../utils/utils.js";
import { FileKind } from "../shared/fileKindDetector.js";
import { os, createElement } from "../framework.js";
import { getHtmlTransformScale } from "../resolution/resolutionManager.js";

const TYPE_LABELS = {
  [FileKind.TEXT]: "TEXT",
  [FileKind.IMAGE]: "IMAGE",
  [FileKind.VIDEO]: "VIDEO",
  [FileKind.AUDIO]: "AUDIO",
  [FileKind.ROM]: "ROM",
  [FileKind.OTHER]: "FILE",
};

const SHOW_DELAY = 500;
const WATCHDOG_INTERVAL = 200;

let tooltipEl = null;
let showTimeout = null;
let watchdogInterval = null;
let anchorEl = null;
let lastPointerX = 0;
let lastPointerY = 0;
let globalHandlersReady = false;

export function scheduleFileTooltip(event, dirPath, name, isFolder) {
  if (isFolder) {
    hideFileTooltip();
    return;
  }
  beginSchedule(event, () => showTooltip(dirPath, name));
}

export function scheduleAppTooltip(event, title) {
  beginSchedule(event, () => showAppTooltip(title));
}

export function hideFileTooltip() {
  cancelPending();
  stopWatchdog();
  anchorEl = null;
  removeTooltipElement();
}

function beginSchedule(event, show) {
  ensureGlobalHandlers();
  cancelPending();
  removeTooltipElement();
  anchorEl = anchorFromEvent(event);
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  startWatchdog();
  showTimeout = setTimeout(() => {
    showTimeout = null;
    show();
  }, SHOW_DELAY);
}

function anchorFromEvent(event) {
  if (event.currentTarget instanceof Element) return event.currentTarget;
  if (event.target instanceof Element) return event.target;
  return null;
}

function ensureGlobalHandlers() {
  if (globalHandlersReady) return;
  globalHandlersReady = true;
  document.addEventListener(
    "pointermove",
    (event) => {
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
    },
    { passive: true },
  );
  document.documentElement.addEventListener("mouseleave", hideFileTooltip);
  document.addEventListener("pointerdown", hideFileTooltip, { capture: true });
  document.addEventListener("dragstart", hideFileTooltip, { capture: true });
  document.addEventListener("scroll", hideFileTooltip, {
    capture: true,
    passive: true,
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideFileTooltip();
  });
  window.addEventListener("blur", hideFileTooltip);
  window.addEventListener("resize", hideFileTooltip);
}

function startWatchdog() {
  stopWatchdog();
  watchdogInterval = setInterval(() => {
    if (!anchorEl || !anchorEl.isConnected || !anchorEl.matches(":hover")) {
      hideFileTooltip();
    }
  }, WATCHDOG_INTERVAL);
}

function stopWatchdog() {
  if (watchdogInterval) {
    clearInterval(watchdogInterval);
    watchdogInterval = null;
  }
}

function cancelPending() {
  if (showTimeout) {
    clearTimeout(showTimeout);
    showTimeout = null;
  }
}

function removeTooltipElement() {
  if (tooltipEl) {
    tooltipEl.remove();
    tooltipEl = null;
  }
}

function buildRow(label, value) {
  const row = createElement("div");
  row.className = "ft-row";
  const labelEl = createElement("span");
  labelEl.className = "ft-label";
  labelEl.textContent = label + ":";
  const valueEl = createElement("span");
  valueEl.className = "ft-value";
  valueEl.textContent = value;
  row.appendChild(labelEl);
  row.appendChild(valueEl);
  return row;
}

function setRowValue(rowEl, value) {
  const valueEl = rowEl.querySelector(".ft-value");
  if (valueEl) valueEl.textContent = value;
}

function prepareShow() {
  cancelPending();
  removeTooltipElement();
  if (anchorEl && (!anchorEl.isConnected || !anchorEl.matches(":hover"))) {
    hideFileTooltip();
    return false;
  }
  return true;
}

function showAppTooltip(title) {
  if (!prepareShow()) return;
  tooltipEl = createElement("div");
  tooltipEl.className = "file-tooltip";
  tooltipEl.appendChild(buildRow("TYPE", "APPLICATION"));
  tooltipEl.appendChild(buildRow("NAME", title));
  mountTooltip();
}

function showTooltip(dirPath, name) {
  if (!prepareShow()) return;
  tooltipEl = createElement("div");
  tooltipEl.className = "file-tooltip";
  tooltipEl.appendChild(buildRow("TYPE", getTypeLabel(name)));
  const sizeRow = buildRow("SIZE", "—");
  tooltipEl.appendChild(sizeRow);
  const dateRow = buildRow("DATE MODIFIED", "—");
  tooltipEl.appendChild(dateRow);
  mountTooltip();
  loadMetadata(dirPath, name, sizeRow, dateRow);
}

function mountTooltip() {
  document.body.appendChild(tooltipEl);
  positionTooltip();
}

async function loadMetadata(dirPath, name, sizeRow, dateRow) {
  let sizeText = "—";
  let dateText = "—";
  try {
    const meta = await os.fs.getMetadata(dirPath, name);
    if (meta.size != null) sizeText = formatSize(meta.size);
    const mtime = meta.mtime ?? meta.mtimeMs;
    if (mtime != null) {
      const date = new Date(mtime);
      if (!Number.isNaN(date.getTime())) dateText = date.toLocaleString();
    }
  } catch {}
  if (!tooltipEl || !tooltipEl.contains(sizeRow)) return;
  setRowValue(sizeRow, sizeText);
  setRowValue(dateRow, dateText);
  positionTooltip();
}

function getTypeLabel(name) {
  const kind = fileKindFromName(name);
  const label = TYPE_LABELS[kind];
  if (label) return label;
  const ext = getExt(name);
  return ext ? ext.toUpperCase() : "FILE";
}

function positionTooltip() {
  if (!tooltipEl) return;
  const { scaleX, scaleY } = getHtmlTransformScale();
  const rect = tooltipEl.getBoundingClientRect();
  const width = rect.width / scaleX;
  const height = rect.height / scaleY;
  const viewportWidth = window.innerWidth / scaleX;
  const viewportHeight = window.innerHeight / scaleY;
  const gapX = 12 / scaleX;
  const gapY = 12 / scaleY;
  const edgeX = 4 / scaleX;
  const edgeY = 4 / scaleY;
  let x = lastPointerX / scaleX + gapX;
  let y = lastPointerY / scaleY + gapY;
  if (x + width > viewportWidth - edgeX) {
    x = lastPointerX / scaleX - width - gapX;
  }
  if (y + height > viewportHeight - edgeY) {
    y = lastPointerY / scaleY - height - gapY;
  }
  x = Math.max(edgeX, Math.min(x, viewportWidth - width - edgeX));
  y = Math.max(edgeY, Math.min(y, viewportHeight - height - edgeY));
  tooltipEl.style.left = `${x}px`;
  tooltipEl.style.top = `${y}px`;
}
