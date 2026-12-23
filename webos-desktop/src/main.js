import "./share/applySharedDesktop.js";
import "./styles/papirusIcons.css";
import { ExplorerApp } from "./apps/explorer.js";
import { WindowManager } from "./windowManager.js";
import { AppLauncher } from "./appLauncher.js";
import { BrowserApp } from "./apps/browser.js";
import { NotepadApp } from "./apps/notepad.js";
import { MediaPlayerApp } from "./apps/mediaPlayer.js";
import { SystemUtilities } from "./system.js";
import { setGameLauncher, initSteamDataManagerCache } from "./games/games.js";
import { FileSystemManager } from "./fs.js";
import { setupStartMenu, toggleStartMenu } from "./desktopui/startMenu.js";
import { DesktopUI } from "./desktopui/desktopui.js";
import { DesktopPeekManager } from "./desktopPeek.js";
import { SettingsApp } from "./settings/settings.js";
import { AppCreatorApp } from "./apps/appCreator.js";
import { OfficeAppProxy } from "./office/officeLoader.js";
import { parseBool } from "./utils/utils.js";
import { NotificationCenter } from "./notificationCenter.js";
import { JsDosApp } from "./apps/jsdos.js";
import { V86App } from "./apps/v86.js";
import { setDesktopUI, handleSteamUrlParam } from "./games/games.js";
import { registerPWA } from "./pwa/pwa.js";
import { initOfflineStatus } from "./offline/offlineStatus.js";
import { initOfflineIndicator } from "./offline/offlineIndicator.js";
import { SessionManager } from "./SessionManager.js";
import { CommandPalette } from "./commandPalette.js";
import { ClipboardManager } from "./systemClipboardManager.js";
import { initializeMirrors } from "./shared/assetResolver.js";
import { applyIconPack, getIconPack } from "./shared/iconPack.js";
import { initLiveIconRefresh } from "./shared/liveIconRefresh.js";
import { appMap } from "./games/gamesList.js";
import { taskbarPositionManager } from "./desktopui/taskbarPositionManager.js";
import { isMobile, isTouchDevice } from "./shared/platformUtils.js";
import { batteryPerformanceManager } from "./services/BatteryPerformanceManager.js";
import { PortManager } from "./services/PortManager.js";
import "./styles/batterySaver.css";
import logoImg from "./assets/logo.png";
import { initializeOSBridge, setDialogExplorerApp } from "./os/index.js";
import { loadApps } from "./AppLoader.js";
import { init } from "./cursorEffect.js";
import { initParticleEffects } from "./desktopEffects/particleEffects.js";
import { versionChecker } from "./versionChecker.js";
import { $, createElement } from "./shared/domUtils.js";
import { StorageKeys } from "./StorageKeys.js";
import { initSystemSfx } from "./sfx/sfxController.js";
import { ServiceKeys } from "./ServiceKeys.js";
import { showBootScreen } from "./bootScreen.js";
import { deckCapture } from "./modes/steamdeck/deckCapture.js";
import { initPopunder } from "./ads.js";
import { tabCloak } from "./stealth/tabCloak.js";
import { bus } from "./core/EventBus.js";
import { trayManager } from "./tray/tray.js";
import { MacControlCenter } from "./modes/macos/ControlCenter.js";
import { MenuBarManager } from "./modes/macos/MenuBarManager.js";
import { applyStartButtonIcon } from "./desktopui/startButtonManager.js";

registerPWA();
initOfflineStatus();
initOfflineIndicator();

document.documentElement.removeAttribute("style");

const root = document.documentElement;
if (isMobile() || isTouchDevice()) {
  root.classList.add("is-mobile");
  document.body.style.cursor = "default";
}

const notificationCenter = new NotificationCenter();
const portManager = new PortManager();
const fileSystemManager = new FileSystemManager();
const windowManager = new WindowManager(notificationCenter);
const desktopPeekManager = new DesktopPeekManager(windowManager);
const clipboardManager = new ClipboardManager(bus);

trayManager.init(windowManager, bus);

const os = initializeOSBridge({
  windowManager,
  fileSystemManager,
  notificationCenter,
  eventBus: bus,
  trayManager,
  portManager,
});

notificationCenter.restorePersistedState();
try {
  taskbarPositionManager.restorePersistedPosition();
} catch {}

os.clipboardManager = clipboardManager;
new MacControlCenter();
init();
window.os = os;
deckCapture.install();

const boot = showBootScreen();

const preloaded = {};

{
  const apps = [
    ["notepadApp", new NotepadApp(os)],
    ["explorerApp", new ExplorerApp(os)],
    ["officeApp", new OfficeAppProxy(os)],
    ["browserApp", new BrowserApp(os)],
    ["jsDosApp", new JsDosApp(os)],
    ["v86app", new V86App(os)],
    ["settingsApp", new SettingsApp(os)],
    ["appCreatorApp", new AppCreatorApp(os)],
    ["mediaPlayerApp", new MediaPlayerApp(os)],
  ];
  for (const [key, instance] of apps) {
    preloaded[key] = instance;
    os.app.register(key, instance);
  }
}

setDialogExplorerApp(preloaded.explorerApp);

const appRegistry = loadApps(os, preloaded);

const explorerApp = preloaded.explorerApp;
const notepadApp = preloaded.notepadApp;
const browserApp = preloaded.browserApp;
const officeApp = preloaded.officeApp;
const jsDosApp = preloaded.jsDosApp;
const v86App = preloaded.v86app;
const settingsApp = preloaded.settingsApp;
const appCreatorApp = preloaded.appCreatorApp;

const appLauncher = new AppLauncher(
  windowManager,
  fileSystemManager,
  os.app.registry,
);
os.setAppLauncher(appLauncher);
windowManager.setAppLauncher(appLauncher);
setGameLauncher(appLauncher);
initSteamDataManagerCache();

appLauncher.setEmulatorApp(os.app.getInstance(ServiceKeys.EMULATOR));

appCreatorApp.restoreInstalledApps();

const desktopUI = new DesktopUI(explorerApp);
os.desktopUI = desktopUI;
os.app.register("desktopUI", desktopUI);
explorerApp.desktopUI = desktopUI;
desktopUI.fs = fileSystemManager;
fileSystemManager.setDesktopUI(desktopUI);
setDesktopUI(desktopUI);

const sessionManager = new SessionManager(os);
os.app.register("sessionManager", sessionManager);
const commandPalette = new CommandPalette(os);
os.app.register("commandPalette", commandPalette);

try {
  tabCloak().init();
} catch {}

const menuBar = new MenuBarManager(os);

SystemUtilities.startClock();
SystemUtilities.setSettings(settingsApp);
SystemUtilities.startTaskbarWeather();

async function start() {
  setTimeout(() => {
    import("./account/syncEngine.js").then(
      ({ syncPull, syncPush, isSyncEnabledPref }) => {
        import("./account/session.js").then(({ isLoggedIn }) => {
          if (isLoggedIn() && isSyncEnabledPref()) {
            syncPull().catch(() => {});
            syncPush().catch(() => {});
          }
        });
      },
    );
  }, 2500);
  try {
    applyIconPack(getIconPack());
  } catch {}
  try {
    initLiveIconRefresh();
  } catch {}
  const papirusEnabled = (() => {
    try {
      const v = os.storage.get(StorageKeys.papirusEnabled);
      return v === true || v === "true" || v === "1";
    } catch {
      return true;
    }
  })();
  if (!papirusEnabled) {
    const faScript = $(
      'script[src*="font-awesome"], script[src*="fontawesome"]',
    );
    if (!faScript) {
      const s = createElement("script");
      s.src =
        "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/js/all.min.js";
      s.defer = true;
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    }
  }

  setTimeout(() => {
    initializeMirrors(appMap);
    try {
      applyStartButtonIcon();
    } catch {}
  }, 100);

  document.documentElement.style.setProperty(
    "--start-logo-url",
    `url("${logoImg}")`,
  );
  try {
    applyStartButtonIcon();
  } catch {}

  setDesktopUI(desktopUI);
  await Promise.allSettled([
    clipboardManager.init(),
    SystemUtilities.loadWallpaper(),
    initParticleEffects(),
  ]);
  windowManager.restorePinnedItems();
  desktopPeekManager.setupPeekButton();

  const queryString = window.location.search;
  const urlParams = new URLSearchParams(queryString);
  const game = urlParams.get("game");
  const app = urlParams.get("app");
  const swf = parseBool(urlParams.get("swf"));
  const steamParam = urlParams.get("steam");
  const steamUserParam = urlParams.get("steamUser");
  const redParam = urlParams.has("red");

  initSystemSfx();
  versionChecker.checkForBootUpdate();
  import("./events/seasonalEvents.js")
    .then(({ initSeasonalEvents }) => initSeasonalEvents())
    .catch((error) => console.error("Seasonal events failed", error));
  const sessionPromise = sessionManager.showLogin();
  await boot.hide();
  await sessionPromise;

  batteryPerformanceManager.init();
  versionChecker.start();
  menuBar.init();
  setTimeout(() => initPopunder(), 5000);

  const url = new URL(location.href);

  if (url.hostname === "yukios.vercel.app") {
    url.hostname = "yukios.netlify.app";
    location.replace(url.toString());
  }

  const pathMatch = window.location.pathname.match(
    /^\/(app|game)\/(.+)\.html$/,
  );
  const featureMatch = window.location.pathname.match(
    /^\/feature\/(.+)\.html$/,
  );
  const isFeatureIndex = window.location.pathname === "/features.html";

  if (pathMatch) {
    const id = pathMatch[2];
    setTimeout(() => {
      appLauncher.launch(id);
    }, 0);
  } else if (featureMatch) {
    const FEATURE_APP_MAP = {
      terminal: "terminalApp",
      games: "steamApp",
      tiling: null,
      "mac-mode": null,
      emulators: null,
      "3d-room": "room3dApp",
      "start-menu": null,
      workspaces: null,
      widgets: null,
      "audio-mixer": null,
      "user-accounts": null,
    };
    const appId = FEATURE_APP_MAP[featureMatch[1]];
    if (appId) {
      setTimeout(() => {
        appLauncher.launch(appId);
      }, 0);
    }
  } else if (isFeatureIndex) {
  } else if (steamParam) {
    setTimeout(() => {
      handleSteamUrlParam(appLauncher, windowManager);
    }, 0);
  } else if (steamUserParam) {
    setTimeout(() => {
      appLauncher.launch("steamApp", false, {
        steamPage: "profile",
        steamUserId: steamUserParam.slice(0, 64),
      });
    }, 0);
  } else if (app) {
    setTimeout(() => {
      appLauncher.launch(app);
    }, 0);
  } else if (game) {
    setTimeout(() => {
      appLauncher.launch(game, swf);
    }, 0);
  }
  if (redParam) {
    setTimeout(() => {
      appLauncher.launch("codeRedApp", false, { autoUnleash: true });
    }, 0);
  }
  setupStartMenu(sessionManager);

  if (window.electronAPI && window.electronAPI.onTrayAction) {
    import("./audioMixer.js").then(({ audioMixer }) => {
      import("./shared/performanceManager.js").then(
        ({ performanceManager }) => {
          import("./modeManager.js").then(({ modeManager, MODES }) => {
            const getSessionMode = () => {
              const active = modeManager.getActiveModes();
              if (active.length === 0) return "normal";
              const m = active[0];
              if (m === MODES.MAC) return "mac";
              if (m === MODES.TILING) return "tiling";
              if (m === MODES.CHROME_OS) return "chromeos";
              if (m === MODES.WIN11) return "win11";
              return m;
            };

            const syncState = () => {
              const mixer = audioMixer();
              const remoteApp = os.app.getInstance(ServiceKeys.REMOTE_HOST);
              window.electronAPI.sendTrayState({
                dnd: os.notify.getDoNotDisturb(),
                muted: mixer ? mixer.muted : false,
                powerMode: performanceManager.getMode(),
                sessionMode: getSessionMode(),
                remoteDesktopActive: !!(remoteApp && remoteApp.hostStreaming),
                remoteDesktopCode:
                  (remoteApp && remoteApp.hostRoomCode) || null,
              });
            };

            window.electronAPI.onTrayAction(async ({ action, value }) => {
              switch (action) {
                case "toggle-dnd": {
                  const current = os.notify.getDoNotDisturb();
                  os.notify.setDoNotDisturb(!current);
                  window.electronAPI.sendTrayState({ dnd: !current });
                  break;
                }
                case "toggle-mute": {
                  const mixer = audioMixer();
                  if (mixer) {
                    mixer.muted = !mixer.muted;
                    mixer.applyMasterToAll();
                    mixer.save();
                    window.electronAPI.sendTrayState({ muted: mixer.muted });
                  }
                  break;
                }
                case "lock-screen": {
                  os.app.lockSession();
                  break;
                }
                case "set-power-mode": {
                  performanceManager.setMode(value);
                  window.electronAPI.sendTrayState({ powerMode: value });
                  break;
                }
                case "set-session-mode": {
                  modeManager.exitAll();
                  const modeMap = {
                    mac: MODES.MAC,
                    chromeos: MODES.CHROME_OS,
                    tiling: MODES.TILING,
                    win11: MODES.WIN11,
                  };
                  const modeId = modeMap[value];
                  if (modeId) modeManager.enter(modeId);
                  window.electronAPI.sendTrayState({ sessionMode: value });
                  break;
                }
                case "remote-stop": {
                  try {
                    await window.electronAPI.stopRemoteHost();
                  } catch {}
                  window.electronAPI.sendTrayState({
                    remoteDesktopActive: false,
                    remoteDesktopCode: null,
                  });
                  break;
                }
              }
            });

            syncState();
            setInterval(() => {
              const remoteApp = os.app.getInstance(ServiceKeys.REMOTE_HOST);
              const active = !!(remoteApp && remoteApp.hostStreaming);
              const code = (remoteApp && remoteApp.hostRoomCode) || null;
              window.electronAPI.sendTrayState({
                remoteDesktopActive: active,
                remoteDesktopCode: code,
              });
            }, 5000);
          });
        },
      );
    });
  }
}

start();
