import { MODES } from "../../modeManager.js";
import { BusEvents } from "../../core/EventBus.js";
import { StorageKeys, os } from "../../framework.js";
import { $, createElement } from "../../shared/domUtils.js";
import { applyTheme } from "../../settings/settingsApply.js";
import { taskbarPositionManager } from "../../desktopui/taskbarPositionManager.js";
import { SessionMode } from "../shared/sessionBase.js";
import {
  MINIMIZE_ANIMATIONS,
  RESTORE_ANIMATIONS,
  CLOSE_ANIMATIONS,
} from "../../windowManager/AnimationSystem.js";

const MAC_MINIMIZE = MINIMIZE_ANIMATIONS.magicLamp;
const MAC_RESTORE = RESTORE_ANIMATIONS.genieFromDock;
const MAC_CLOSE = CLOSE_ANIMATIONS.zoomToDock;

const macSession = new SessionMode(MODES.MAC);

export function applyMacSettings() {
  os.storage.set(StorageKeys.dockEnabled, "true");
  macSession.enter();
  const prev =
    taskbarPositionManager.getCurrentPosition() ||
    os.storage.get(StorageKeys.taskbarPosition) ||
    "bottom";
  os.storage.set(StorageKeys.macPrevTaskbar, prev);
  os.storage.set(StorageKeys.theme, "macos-fluent");
  applyTheme(
    "macos-fluent",
    () => os.storage.get(StorageKeys.customColors) || null,
  );
  os.storage.set(StorageKeys.taskbarPosition, "top");
  taskbarPositionManager.setPosition("top");
  if (!os.storage.get(StorageKeys.macPrevAlign)) {
    os.storage.set(
      StorageKeys.macPrevAlign,
      os.storage.get(StorageKeys.taskbarAlignment) || "left",
    );
  }
  os.storage.set(StorageKeys.taskbarAlignment, "center");
  os.storage.set(StorageKeys.windowMinimizeAnimation, MAC_MINIMIZE);
  os.storage.set(StorageKeys.windowRestoreAnimation, MAC_RESTORE);
  os.storage.set(StorageKeys.windowCloseAnimation, MAC_CLOSE);
  taskbarPositionManager.applyAlignment("center");
  loadSfProFonts();
}

export function disableMacSettings() {
  macSession.exit();
  os.storage.set(StorageKeys.dockEnabled, "false");
  os.events.emit(BusEvents.SETTINGS_CHANGED, {});
  const currentTheme = os.storage.get(StorageKeys.theme);
  if (currentTheme === "macos-fluent") {
    os.storage.set(StorageKeys.theme, "yukios");
    applyTheme(
      "yukios",
      () => os.storage.get(StorageKeys.customColors) || null,
    );
  }
  if (os.storage.get(StorageKeys.windowMinimizeAnimation) === MAC_MINIMIZE) {
    os.storage.set(
      StorageKeys.windowMinimizeAnimation,
      MINIMIZE_ANIMATIONS.taskbarShrink,
    );
  }
  if (os.storage.get(StorageKeys.windowRestoreAnimation) === MAC_RESTORE) {
    os.storage.set(
      StorageKeys.windowRestoreAnimation,
      RESTORE_ANIMATIONS.fromTaskbar,
    );
  }
  if (os.storage.get(StorageKeys.windowCloseAnimation) === MAC_CLOSE) {
    os.storage.set(
      StorageKeys.windowCloseAnimation,
      CLOSE_ANIMATIONS.scaleDownCenter,
    );
  }
  const wasMacActive =
    !!os.storage.get(StorageKeys.macPrevAlign) ||
    !!os.storage.get(StorageKeys.macPrevTaskbar);
  let prevPos = os.storage.get(StorageKeys.macPrevTaskbar) || "bottom";
  const stored = os.storage.get(StorageKeys.taskbarPosition);
  if (
    stored &&
    ["top", "bottom", "left", "right"].includes(stored) &&
    stored !== "top"
  )
    prevPos = stored;
  const restorePos = ["top", "bottom", "left", "right"].includes(prevPos)
    ? prevPos
    : "bottom";
  os.storage.set(StorageKeys.taskbarPosition, restorePos);
  taskbarPositionManager.setPosition(restorePos);
  os.storage.remove(StorageKeys.macPrevTaskbar);
  if (wasMacActive) {
    const prevAlign = os.storage.get(StorageKeys.macPrevAlign);
    const restoreAlign = ["left", "center", "right"].includes(prevAlign)
      ? prevAlign
      : "left";
    os.storage.set(StorageKeys.taskbarAlignment, restoreAlign);
    taskbarPositionManager.applyAlignment(restoreAlign);
    os.storage.remove(StorageKeys.macPrevAlign);
  } else {
    taskbarPositionManager.applyAlignment(
      os.storage.get(StorageKeys.taskbarAlignment) || "left",
    );
  }
}

function loadSfProFonts() {
  const existingLink = $('link[href*="SF-Pro"]');
  if (!existingLink) {
    const link = createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.cdnfonts.com/css/sf-pro-display";
    document.head.appendChild(link);
  }
}
