import { os, StorageKeys } from "../framework.js";
import { resolveIconUrl } from "./assetResolver.js";
import { $, createElement, bindEvent } from "./domUtils.js";

const roles = [
  {
    name: "wait",
    match: '[aria-busy="true"]',
    selector: ':is(body [aria-busy="true"], body [aria-busy="true"] *)',
    hotspot: [0, 0],
    fallback: "wait",
    frameMs: 250,
  },
  {
    name: "not-allowed",
    match: ":disabled",
    selector: ":is(body :disabled, body :disabled *)",
    hotspot: [15, 15],
    fallback: "not-allowed",
  },
  {
    name: "text",
    match:
      'input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="file"]), textarea, [contenteditable="true"]',
    selector:
      ':is(body :where(input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="file"]), textarea, [contenteditable="true"]):not(.miku-none))',
    hotspot: [15, 16],
    fallback: "text",
  },
  {
    name: "pointer",
    match: 'a, button, select, label, summary, [role="button"]',
    selector:
      ':is(body a, body button, body select, body label, body summary, body [role="button"], body a *, body button *, body select *, body label *, body summary *, body [role="button"] *)',
    hotspot: [5, 1],
    fallback: "pointer",
    frameMs: 350,
  },
  {
    name: "move",
    match: '[draggable="true"]',
    selector: ':is(body [draggable="true"], body [draggable="true"] *)',
    hotspot: [15, 16],
    fallback: "move",
  },
  {
    name: "default",
    match: "*",
    selector: ":is(html, body, body *)",
    hotspot: [0, 0],
    fallback: "auto",
    frameMs: 250,
  },
];

const stillImages = {};
let frames = {};
let sheetsRequested = false;
let timer = null;
let hovered = null;
let styledElement = null;
let originalCursor = null;
let appliedImage = "";

function assetUrl(fileName) {
  return resolveIconUrl(`static/cursors/miku/${fileName}.webp`);
}

function animationAllowed() {
  const raw = os.storage.get(StorageKeys.mikuCursorAnimation);
  const userEnabled =
    raw == null || raw === true || raw === "true" || raw === "1";
  return (
    userEnabled &&
    !["potato", "performance"].includes(
      document.documentElement.dataset.performance,
    )
  );
}

function cursorValue(role, image) {
  return `url("${image}") ${role.hotspot[0]} ${role.hotspot[1]}, ${role.fallback}`;
}

function renderStyle() {
  const style = $("#yukios-miku-cursor");
  if (!style) return;
  style.textContent = [...roles]
    .reverse()
    .map((role) => {
      const image = role.frameMs ? frames[role.name]?.[0] : assetUrl(role.name);
      return image
        ? `${role.selector} { cursor: ${cursorValue(role, image)} !important; }`
        : "";
    })
    .join("\n");
}

function sliceSheet(sheet) {
  const canvas = createElement("canvas", {
    attributes: { width: "32", height: "32" },
  });
  const context = canvas.getContext("2d");
  return Array.from({ length: 8 }, (unused, index) => {
    context.clearRect(0, 0, 32, 32);
    context.drawImage(sheet, index * 32, 0, 32, 32, 0, 0, 32, 32);
    return canvas.toDataURL();
  });
}

function loadSheets() {
  if (sheetsRequested) return;
  sheetsRequested = true;
  roles
    .filter((role) => role.frameMs)
    .forEach((role) => {
      const sheet = new Image();
      sheet.crossOrigin = "anonymous";
      sheet.onload = () => {
        frames[role.name] = sliceSheet(sheet);
        renderStyle();
      };
      sheet.src = assetUrl(`${role.name}-sprite`);
    });
}

function roleFor(element) {
  return (
    roles.find((role) => element.closest(role.match)) || roles[roles.length - 1]
  );
}

function restoreHovered() {
  if (styledElement) {
    if (originalCursor.value)
      styledElement.style.setProperty(
        "cursor",
        originalCursor.value,
        originalCursor.priority,
      );
    else styledElement.style.removeProperty("cursor");
  }
  styledElement = null;
  originalCursor = null;
  appliedImage = "";
}

function trackHovered(event) {
  hovered = event.target instanceof Element ? event.target : null;
}

function tick() {
  if (document.hidden) return;
  const role = hovered ? roleFor(hovered) : null;
  const roleFrames = role && animationAllowed() ? frames[role.name] : null;
  if (!roleFrames || styledElement !== hovered) restoreHovered();
  if (!roleFrames) return;
  if (!styledElement) {
    styledElement = hovered;
    originalCursor = {
      value: hovered.style.getPropertyValue("cursor"),
      priority: hovered.style.getPropertyPriority("cursor"),
    };
  }
  const image = roleFrames[Math.floor(performance.now() / role.frameMs) % 8];
  if (image === appliedImage) return;
  appliedImage = image;
  hovered.style.setProperty("cursor", cursorValue(role, image), "important");
}

export function applyMikuCursor(enabled) {
  if (!enabled) return removeMikuCursor();
  if ($("#yukios-custom-cursor")) return;
  if (!$("#yukios-miku-cursor"))
    document.head.appendChild(
      createElement("style", { id: "yukios-miku-cursor" }),
    );
  loadSheets();
  renderStyle();
  if (timer) return;
  bindEvent(document, "pointerover", trackHovered, { passive: true });
  timer = setInterval(tick, 250);
}

export function removeMikuCursor() {
  $("#yukios-miku-cursor")?.remove();
  clearInterval(timer);
  timer = null;
  document.removeEventListener("pointerover", trackHovered);
  restoreHovered();
  hovered = null;
}
