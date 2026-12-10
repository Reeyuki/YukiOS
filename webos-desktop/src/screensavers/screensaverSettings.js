import { os, StorageKeys } from "../framework.js";
import { $, $$, bindEvent } from "../shared/domUtils.js";
import { getSelectMenuValue } from "../shared/selectMenu.js";
import {
  CLASSIC_LOCK_ID,
  DEFAULT_SCREENSAVER_ID,
  WIN7_SCREENSAVERS,
  getScreensaverId,
  setScreensaverId,
  mountScreensaver,
  startDesktopScreensaverPreview,
  stopDesktopScreensaverPreview,
  toggleDesktopScreensaverPreview,
  getDesktopPreviewSaverId,
} from "./win7Screensavers.js";

export function renderScreensaverTiles() {
  const selectedId = getScreensaverId();
  const saverTiles = WIN7_SCREENSAVERS.map((saver) => {
    const deskClass = saver.desk ? " win7-saver-desk" : "";
    const activeClass = saver.id === selectedId ? " active" : "";
    return `
      <div class="win7-saver-tile-wrap">
        <button type="button" class="win7-saver-tile${activeClass}" data-win7-saver-tile="${saver.id}" aria-pressed="${saver.id === selectedId}">
          <span class="win7-saver-stage${deskClass}"><canvas data-win7-saver-preview="${saver.id}" aria-hidden="true"></canvas></span>
          <span class="win7-saver-tile-name">${saver.label}</span>
          <span class="win7-saver-tile-desc">${saver.description}</span>
        </button>
        <button type="button" class="win7-saver-expand" data-win7-saver-desktop-preview="${saver.id}" title="Show ${saver.label} on desktop background" aria-label="Show ${saver.label} on desktop background"><i class="fas fa-expand" aria-hidden="true"></i></button>
      </div>`;
  }).join("");
  const classicActive = selectedId === CLASSIC_LOCK_ID;
  return `
    ${saverTiles}
    <div class="win7-saver-tile-wrap">
      <button type="button" class="win7-saver-tile${classicActive ? " active" : ""}" data-win7-saver-tile="${CLASSIC_LOCK_ID}" aria-pressed="${classicActive}">
        <span class="win7-saver-stage win7-saver-stage--classic"><i class="fas fa-lock" aria-hidden="true"></i></span>
        <span class="win7-saver-tile-name">Classic Lock Screen</span>
        <span class="win7-saver-tile-desc">Go straight to the sign in screen</span>
      </button>
    </div>`;
}

export function bindScreensaverSettings(win, showSaved) {
  const grid = $("#win7-saver-grid", win);
  if (!grid) return;

  $$("[data-win7-saver-preview]", grid).forEach((canvas) => {
    mountScreensaver(canvas, canvas.dataset.win7SaverPreview, { maxDpr: 1 });
  });

  function syncPreviewUI() {
    const activeId = getDesktopPreviewSaverId();
    $$("[data-win7-saver-desktop-preview]", grid).forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.win7SaverDesktopPreview === activeId,
      );
    });
    const previewButton = $("#settingsScreensaverPreviewNow", win);
    if (previewButton) {
      previewButton.classList.toggle("active", !!activeId);
    }
    const label = $("[data-screensaver-preview-label]", win);
    if (label) {
      label.textContent = activeId ? "Stop preview" : "Preview fullscreen";
    }
  }

  function handlePreviewStop() {
    syncPreviewUI();
  }

  $$("[data-win7-saver-tile]", grid).forEach((tile) => {
    bindEvent(tile, "click", () => {
      const id = tile.dataset.win7SaverTile;
      if (!setScreensaverId(id)) return;
      $$("[data-win7-saver-tile]", grid).forEach((other) => {
        const isActive = other === tile;
        other.classList.toggle("active", isActive);
        other.setAttribute("aria-pressed", String(isActive));
      });
      if (getDesktopPreviewSaverId()) {
        if (id === CLASSIC_LOCK_ID) {
          stopDesktopScreensaverPreview();
        } else {
          startDesktopScreensaverPreview(id, handlePreviewStop);
        }
        syncPreviewUI();
      }
      if (showSaved) showSaved();
    });
  });

  $$("[data-win7-saver-desktop-preview]", grid).forEach((button) => {
    bindEvent(button, "click", (event) => {
      event.stopPropagation();
      toggleDesktopScreensaverPreview(
        button.dataset.win7SaverDesktopPreview,
        handlePreviewStop,
      );
      syncPreviewUI();
    });
  });

  const previewNowButton = $("#settingsScreensaverPreviewNow", win);
  if (previewNowButton) {
    bindEvent(previewNowButton, "click", () => {
      if (getDesktopPreviewSaverId()) {
        stopDesktopScreensaverPreview();
      } else {
        const selectedId = getScreensaverId();
        startDesktopScreensaverPreview(
          selectedId === CLASSIC_LOCK_ID ? DEFAULT_SCREENSAVER_ID : selectedId,
          handlePreviewStop,
        );
      }
      syncPreviewUI();
    });
  }

  const waitSelect = $("#settingsScreensaverWait", win);
  if (waitSelect) {
    bindEvent(waitSelect, "change", () => {
      const value = getSelectMenuValue("settingsScreensaverWait", win);
      if (value === null) return;
      try {
        os.storage.set(StorageKeys.screensaverWaitMinutes, value);
      } catch {}
      if (showSaved) showSaved();
    });
  }

  syncPreviewUI();
}
