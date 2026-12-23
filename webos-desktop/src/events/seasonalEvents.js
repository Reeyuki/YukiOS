import { os, StorageKeys } from "../framework.js";
import { $, bindEvent, createElement } from "../shared/domUtils.js";
import { SEASONAL_EVENTS } from "./eventRegistry.js";
import "./seasonal.css";

export const EVENT_MODES = ["auto", "on", "off"];

const RECHECK_MS = 60000;
const LOGIN_FADE_MS = 500;

let initialized = false;
let currentMount = null;
let motionEnabled = true;
let motionQuery = null;

export const findEvent = (id) =>
  SEASONAL_EVENTS.find((event) => event.id === id);

export function getEventMode(id) {
  const mode = os.storage.get(findEvent(id).modeKey);
  return EVENT_MODES.includes(mode) ? mode : "auto";
}

export function setEventMode(id, mode) {
  if (mode === "on") {
    SEASONAL_EVENTS.filter(
      (event) => event.id !== id && getEventMode(event.id) === "on",
    ).forEach((event) => os.storage.set(event.modeKey, "auto"));
  }
  os.storage.set(findEvent(id).modeKey, mode);
}

export function areEventsEnabled() {
  return os.storage.get(StorageKeys.seasonalEventsEnabled) !== false;
}

export function setEventsEnabled(enabled) {
  os.storage.set(StorageKeys.seasonalEventsEnabled, Boolean(enabled));
}

export function getAvailableEvent() {
  const forced = SEASONAL_EVENTS.find(
    (event) => getEventMode(event.id) === "on",
  );
  if (forced) return forced;
  return (
    SEASONAL_EVENTS.find(
      (event) => getEventMode(event.id) === "auto" && event.isInSeason(),
    ) || null
  );
}

export function getActiveEvent() {
  return areEventsEnabled() ? getAvailableEvent() : null;
}

export function getQuickToggle() {
  const event = getAvailableEvent();
  if (!event) return null;
  const enabled = areEventsEnabled();
  return {
    icon: event.icon,
    enabled,
    label: `${enabled ? "Turn off" : "Turn on"} ${event.name} decorations`,
    run: () => setEventsEnabled(!enabled),
  };
}

function loginOverlay() {
  return $("#session-overlay:not(.exit)");
}

function destroyMount(mount) {
  mount.destroyed = true;
  for (const part of mount.parts.splice(0)) {
    try {
      part.destroy();
    } catch (error) {
      console.error("Seasonal part failed to stop", error);
    }
  }
  mount.layers.forEach((layer) => layer.remove());
}

async function mountPart(mount, load, layer) {
  try {
    const mountInto = await load();
    if (mount.destroyed) return;
    const part = mountInto(layer);
    mount.parts.push(part);
    part.setMotion(motionEnabled);
  } catch (error) {
    console.error("Seasonal part failed to start", error);
  }
}

async function loadParts(mount, scenery, front) {
  for (const load of mount.event.scenery) await mountPart(mount, load, scenery);
  if (!front) return;
  for (const load of mount.event.desktopExtras)
    await mountPart(mount, load, front);
}

function createMount(event, host) {
  const scenery = createElement("div", {
    className: "seasonal-layer",
    attributes: { "aria-hidden": "true" },
  });
  const front =
    host === document.body
      ? createElement("div", { className: "seasonal-front-layer" })
      : null;
  const layers = front ? [scenery, front] : [scenery];
  host.append(...layers);
  const mount = { event, host, layers, parts: [], destroyed: false };
  loadParts(mount, scenery, front);
  return mount;
}

function releaseMount(mount) {
  const isFadingOut = mount.host.classList.contains("exit");
  if (isFadingOut) setTimeout(() => destroyMount(mount), LOGIN_FADE_MS);
  else destroyMount(mount);
}

function syncLoginToggle(overlay) {
  if (!overlay) return;
  const toggle = getQuickToggle();
  let button = $(".seasonal-login-toggle", overlay);
  if (!toggle) {
    button?.remove();
    return;
  }
  if (!button) {
    button = createElement("button", {
      className: "session-settings-btn seasonal-login-toggle",
      attributes: { type: "button" },
    });
    bindEvent(button, "click", (event) => {
      event.stopPropagation();
      getQuickToggle()?.run();
    });
    overlay.append(button);
  }
  button.title = toggle.label;
  button.setAttribute("aria-label", toggle.label);
  button.setAttribute("aria-pressed", String(toggle.enabled));
  button.replaceChildren(createElement("i", { className: toggle.icon }));
}

function syncEvents() {
  const event = getActiveEvent();
  const overlay = loginOverlay();
  const host = overlay || document.body;
  syncLoginToggle(overlay);
  if (currentMount?.event === event && currentMount?.host === host) return;
  if (currentMount) releaseMount(currentMount);
  currentMount = null;
  if (!event) {
    delete document.documentElement.dataset.event;
    return;
  }
  document.documentElement.dataset.event = event.id;
  currentMount = createMount(event, host);
}

function syncMotion() {
  const next =
    !document.hidden &&
    !motionQuery.matches &&
    !document.documentElement.classList.contains("battery-saver");
  if (next === motionEnabled) return;
  motionEnabled = next;
  currentMount?.parts.forEach((part) => part.setMotion(next));
}

function watchLoginOverlay() {
  const exitObserver = new MutationObserver(syncEvents);
  let watched = null;
  const watch = () => {
    const overlay = $("#session-overlay");
    if (overlay === watched) return;
    exitObserver.disconnect();
    watched = overlay;
    if (overlay)
      exitObserver.observe(overlay, {
        attributes: true,
        attributeFilter: ["class"],
      });
    syncEvents();
  };
  new MutationObserver(watch).observe(document.body, { childList: true });
  watch();
}

export function initSeasonalEvents() {
  if (initialized) return;
  initialized = true;
  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  bindEvent(motionQuery, "change", syncMotion);
  bindEvent(document, "visibilitychange", () => {
    syncMotion();
    syncEvents();
  });
  new MutationObserver(syncMotion).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  [
    StorageKeys.seasonalEventsEnabled,
    ...SEASONAL_EVENTS.map((event) => event.modeKey),
  ].forEach((key) => os.storage.subscribe(key, syncEvents));
  setInterval(syncEvents, RECHECK_MS);
  syncMotion();
  watchLoginOverlay();
  syncEvents();
}
