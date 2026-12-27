import { os, $, $$, bindEvent } from "../framework.js";
import { formatSize } from "../utils/utils.js";
import { isOnline, onConnectivityChange } from "../offline/offlineStatus.js";
import {
  offlineSupported,
  loadCatalog,
  getInstalledPacks,
  downloadPack,
  deletePack,
  getShellStatus,
  getStorageUsage,
  clearRuntimeCache,
  RUNTIME_BUDGET_BYTES,
  requestPersistence,
} from "../offline/offlinePacks.js";

export function renderOfflinePane() {
  return `
    <div id="pane-offline" class="settings-category-pane">
      <div class="settings-category-header">Offline</div>
      <div id="offline-content"></div>
    </div>
  `;
}

function packsBytes(installed) {
  let bytes = 0;
  for (const meta of installed.values()) bytes += (meta && meta.size) || 0;
  return bytes;
}

function usageRow(title, desc, extra = "") {
  return `
      <div class="settings-row">
        <div class="settings-label-group">
          <span class="settings-label-title">${title}</span>
          <span class="settings-label-desc">${desc}</span>
        </div>
        ${extra}
      </div>`;
}

function statusCard(shell, usage, installed, controlled) {
  const shellText = shell.ready
    ? `Ready. ${shell.files} files cached, ${formatSize(shell.bytes)}.`
    : controlled
      ? "Caching in progress or unavailable."
      : "Not cached yet. Reload once while online to enable offline use.";
  const packs = packsBytes(installed);
  const other = Math.max(
    0,
    usage.usage - shell.bytes - packs - usage.temporary,
  );
  const siteTotal = usage.quota
    ? `${formatSize(usage.usage)} of ${formatSize(usage.quota)} browser quota`
    : "Storage estimate unavailable";
  const clearBtn =
    '<button class="settings-btn" id="offline-clear-runtime"><i class="fas fa-broom"></i> Clear temporary cache</button>';
  return `
    <div class="settings-card">
      <div class="settings-card-header"><i class="fas fa-plane"></i> Status</div>
      ${usageRow("Connection", isOnline() ? "Online" : "Offline")}
      ${usageRow("Desktop and core apps", shellText)}
    </div>
    <div class="settings-card">
      <div class="settings-card-header"><i class="fas fa-database"></i> Storage</div>
      ${usageRow("Offline packs", formatSize(packs))}
      ${usageRow("Temporary cache", `${formatSize(usage.temporary)} of ${formatSize(RUNTIME_BUDGET_BYTES)} limit. Small files saved while you browse.`, clearBtn)}
      ${usageRow("Other site data", `${formatSize(other)}. Files, settings and app data stored by YukiOS. Not part of offline mode.`)}
      ${usageRow("Total for this site", siteTotal)}
    </div>
  `;
}

function packRow(pack, installed) {
  const action = installed
    ? `<button class="settings-btn settings-btn-warning offline-pack-delete" data-id="${pack.id}"><i class="fas fa-trash"></i> Delete</button>`
    : `<button class="settings-btn offline-pack-download" data-id="${pack.id}"><i class="fas fa-download"></i> Download</button>`;
  return `
    <div class="settings-row offline-pack-row" data-id="${pack.id}">
      <i class="${pack.icon}"></i>
      <div class="settings-label-group">
        <span class="settings-label-title">${pack.title} (${formatSize(pack.size)})</span>
        <span class="settings-label-desc">${installed ? "Downloaded. " : ""}${pack.description}</span>
        <div class="offline-pack-bar" hidden><div></div></div>
      </div>
      ${action}
      <button class="settings-btn offline-pack-cancel" data-id="${pack.id}" hidden><i class="fas fa-xmark"></i> Cancel</button>
    </div>
  `;
}

export function bindOfflinePane(win) {
  const container = $("#offline-content", win);
  if (!container) return;
  const active = new Map();

  const render = async () => {
    if (!offlineSupported()) {
      container.innerHTML = `<div class="settings-card"><div class="settings-row"><div class="settings-label-group"><span class="settings-label-title">Offline mode is not supported</span><span class="settings-label-desc">This browser has no service worker or Cache API support.</span></div></div></div>`;
      return;
    }
    const [shell, usage, installed] = await Promise.all([
      getShellStatus(),
      getStorageUsage(),
      getInstalledPacks(),
    ]);
    let catalog = null;
    try {
      catalog = await loadCatalog();
    } catch {}
    const packs = catalog
      ? catalog.packs
          .map((pack) => packRow(pack, installed.has(pack.id)))
          .join("")
      : `<div class="settings-row"><div class="settings-label-group"><span class="settings-label-title">Pack list unavailable</span><span class="settings-label-desc">Connect to the internet to see downloadable packs.</span></div></div>`;
    container.innerHTML = `
      ${statusCard(shell, usage, installed, !!navigator.serviceWorker.controller)}
      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-box-archive"></i> Offline packs</div>
        ${packs}
      </div>
    `;
    bindActions(catalog);
  };

  const startDownload = async (btn, catalog) => {
    if (!isOnline()) {
      await os.dialog.alert(
        "You are offline",
        "Reconnect to the internet to download packs.",
      );
      return;
    }
    const pack = catalog.packs.find((p) => p.id === btn.dataset.id);
    const row = btn.closest(".offline-pack-row");
    const bar = $(".offline-pack-bar", row);
    const fill = bar.firstElementChild;
    const cancel = $(".offline-pack-cancel", row);
    const desc = $(".settings-label-desc", row);
    const controller = new AbortController();
    active.set(pack.id, controller);
    btn.disabled = true;
    bar.hidden = false;
    cancel.hidden = false;
    bindEvent(cancel, "click", () => controller.abort());
    await requestPersistence();
    try {
      await downloadPack(pack, {
        signal: controller.signal,
        onProgress: ({ done, total, completed, count }) => {
          fill.style.width = `${Math.round((done / total) * 100)}%`;
          desc.textContent = `${completed} of ${count} files, ${formatSize(done)} of ${formatSize(total)}`;
        },
      });
      os.notify.send("Offline", `${pack.title} is ready for offline use.`, {
        type: "success",
        duration: 3000,
        icon: "fas fa-check-circle",
      });
    } catch (error) {
      if (error.name !== "AbortError")
        await os.dialog.alert(
          "Download failed",
          `${pack.title} could not be downloaded: ${error.message}`,
        );
    } finally {
      active.delete(pack.id);
      render();
    }
  };

  const bindActions = (catalog) => {
    const clearBtn = $("#offline-clear-runtime", container);
    if (clearBtn)
      bindEvent(clearBtn, "click", async () => {
        await clearRuntimeCache();
        render();
      });

    $$(".offline-pack-download", container).forEach((btn) => {
      bindEvent(btn, "click", () => startDownload(btn, catalog));
    });
    $$(".offline-pack-delete", container).forEach((btn) => {
      bindEvent(btn, "click", async () => {
        const confirmed = await os.dialog.confirm(
          "Delete offline pack",
          "Remove the downloaded files for this pack from this device?",
        );
        if (!confirmed) return;
        await deletePack(btn.dataset.id);
        render();
      });
    });
  };

  const stopListening = onConnectivityChange(() => {
    if (!win.isConnected) return stopListening();
    if (!active.size) render();
  });
  win.addEventListener("remove", stopListening, { once: true });

  render();
}
