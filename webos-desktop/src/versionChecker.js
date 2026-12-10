import { YUKIOS_VERSION } from "./apps/about.js";
import { StorageKeys, os, MODES } from "./framework.js";

const VERSION_URL =
  "https://raw.githubusercontent.com/reeyuki/YukiOS/main/webos-desktop/version.txt";
const RELEASE_API =
  "https://api.github.com/repos/reeyuki/yukios/releases/latest";
const RELEASES_PAGE = "https://github.com/reeyuki/yukios/releases/latest";
const CHECK_INTERVAL = 6 * 60 * 60 * 1000;
const TRAY_ID = "versionChecker";
const BOOT_RELOAD_KEY = "yukios.bootUpdateReload";
const AUTO_UPDATE_HOSTS = new Set(["yukios.pages.dev", "yukios.netlify.app"]);

function isNewer(remote, current) {
  const clean = (v) => v.replace(/^v/i, "").split(".").map(Number);
  const r = clean(remote);
  const c = clean(current);
  if (r.some(isNaN) || c.some(isNaN)) return false;
  for (let i = 0; i < Math.max(r.length, c.length); i++) {
    const a = r[i] || 0;
    const b = c[i] || 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
}

const isElectronApp = () => !!window.electronAPI?.openExternal;

// Installed desktop apps only update through a published release, so ask the
// releases API instead of main's version.txt (which can be ahead of any release).
async function fetchRemoteVersion() {
  if (!isElectronApp()) {
    const response = await fetch(VERSION_URL, { cache: "no-cache" });
    return response.ok ? (await response.text()).trim() : "";
  }
  const response = await fetch(RELEASE_API, {
    headers: { Accept: "application/vnd.github.v3+json" },
  });
  if (!response.ok) return "";
  const release = await response.json();
  return (release.tag_name || "").trim();
}

async function hardReload() {
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {}
  window.location.reload();
}

async function openUpdatePage() {
  if (isElectronApp()) {
    window.electronAPI.openExternal(RELEASES_PAGE);
    return;
  }
  await hardReload();
}

class VersionChecker {
  constructor() {
    this.intervalId = null;
  }

  async check() {
    try {
      const remoteVersion = await fetchRemoteVersion();
      if (!remoteVersion) return;

      const currentVersion = YUKIOS_VERSION;
      const lastKnownRemote = os.storage.get(
        StorageKeys.lastKnownRemoteVersion,
      );

      os.storage.set(StorageKeys.lastVersionCheck, Date.now().toString());

      if (isNewer(remoteVersion, currentVersion)) {
        os.storage.set(StorageKeys.lastKnownRemoteVersion, remoteVersion);

        if (lastKnownRemote !== remoteVersion) {
          os.notify.send(
            "Update Available",
            `YukiOS ${remoteVersion} is now available!`,
            {
              type: "info",
              duration: 0,
              icon: "fa-download",
              appSource: "Version Checker",
              variant: "cartridge",
              badge: remoteVersion,
              actions: [
                { label: "Update", primary: true, onSelect: openUpdatePage },
                { label: "Later" },
              ],
            },
          );
        }

        if (!os.tray.isRegistered(TRAY_ID) && !os.modes.isActive(MODES.MAC)) {
          os.tray.register(
            TRAY_ID,
            "fas fa-download",
            `Update: ${remoteVersion}`,
            {
              resident: true,
              priority: 100,
              onClick: openUpdatePage,
            },
          );
        } else {
          os.tray.updateLabel(TRAY_ID, `Update: ${remoteVersion}`);
        }
      } else {
        if (os.tray.isRegistered(TRAY_ID)) {
          os.tray.unregister(TRAY_ID);
        }
        if (lastKnownRemote && !isNewer(lastKnownRemote, currentVersion)) {
          os.storage.remove(StorageKeys.lastKnownRemoteVersion);
        }
      }
    } catch {
      // fail silently
    }
  }

  async checkForBootUpdate() {
    if (isElectronApp() || import.meta.env?.VITE_DEV_BUILD) return;
    if (!AUTO_UPDATE_HOSTS.has(window.location.hostname)) return;
    try {
      const remoteVersion = await fetchRemoteVersion();
      if (!remoteVersion || !isNewer(remoteVersion, YUKIOS_VERSION)) return;
      const flag = `${BOOT_RELOAD_KEY}:${remoteVersion}`;
      if (sessionStorage.getItem(BOOT_RELOAD_KEY) === flag) return;
      sessionStorage.setItem(BOOT_RELOAD_KEY, flag);
      await hardReload();
    } catch {}
  }

  start() {
    this.check();
    this.intervalId = setInterval(() => this.check(), CHECK_INTERVAL);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (os.tray.isRegistered(TRAY_ID)) {
      os.tray.unregister(TRAY_ID);
    }
  }
}

export const versionChecker = new VersionChecker();
