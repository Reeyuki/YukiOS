import { BusEvents } from "./core/EventBus.js";
import { PREDEFINED_AVATARS } from "./utils/avatarData.js";
import { SystemUtilities } from "./system.js";
import { playSfx, SystemSfx } from "./sfx/systemSfx.js";
import { YUKIOS_VERSION } from "./apps/about.js";
import { resolveAvatarUrl } from "./social/avatarResolver.js";
import { $, createElement } from "./shared/domUtils.js";
import { resolveAppId, generateUUID, timeAgo } from "./utils/utils.js";
import { StorageKeys, os, ServiceKeys } from "./framework.js";
import { KeybindManager } from "./keybindManager.js";
import { applyTheme } from "./settings/settingsApply.js";
import { taskbarPositionManager } from "./desktopui/taskbarPositionManager.js";
import { fetchLiveStats } from "./analytics.js";
import { liveActivityManager } from "./social/liveActivityManager.js";
import { modeManager, MODES } from "./modeManager.js";
import {
  createAdaptiveInterval,
  isReducedActivity,
} from "./shared/pollThrottle.js";
import { applyMacSettings, disableMacSettings } from "./modes/macos/session.js";
import {
  applyTilingSettings,
  disableTilingSettings,
} from "./modes/tiling/session.js";
import {
  applyChromeOsSettings,
  disableChromeOsSettings,
} from "./modes/chromeos/session.js";
import {
  applySteamDeckSettings,
  disableSteamDeckSettings,
} from "./modes/steamdeck/session.js";
import {
  applyWin11Settings,
  disableWin11Settings,
} from "./modes/win11/session.js";
import {
  setupWin11SessionUI,
  unmountWin11SessionUI,
  isWin11SessionUI,
} from "./modes/win11/Win11LockScreen.js";
import {
  applyWin11LoginWallpaper,
  resetWin11LoginWallpaper,
} from "./modes/win11/Win11Wallpaper.js";
import { getRecentNews } from "./apps/news.js";
import { groupNewsByDay } from "./newsData.js";
import { pickLoginTip } from "./shared/loginTips.js";
import { BOOT_ANIMATIONS, pickAnimation } from "./bootAnimations.js";
import { runLoopingBootPreview } from "./bootScreen.js";
import {
  getScreensaverId,
  getScreensaverWaitMs,
  showLockScreensaver,
  stopDesktopScreensaverPreview,
} from "./screensavers/win7Screensavers.js";
import gsap from "gsap";
import logoImg from "./assets/logo.png";
import { setDeckBootVideoSkip } from "./modes/steamdeck/deckBootVideo.js";

export class SessionManager {
  constructor(os) {
    this.os = os;
    this.currentSession = null;
    this.container = null;
    this.isLocked = false;
    this.timeInterval = null;
    this.userHistory = this.loadUserHistory();
    this.sessionState = "login";
    this.skipSetup = false;
    this.selectedUser = null;
    this.selectedSession =
      os.storage.get(StorageKeys.selectedSession) || "Yuki Desktop(Default)";

    this.ensureUserId();
    this.setupProfileUpdateListener();
    this.startTime = Date.now();
    this.uptimeInterval = null;
    this.contextMenuHandler = null;
    this.keyboardHandler = null;
    this.idleTimer = null;
    this.screensaverHandle = null;
    this.boundResetIdle = this.handleActivity.bind(this);
    this.signingIn = false;
    this.onSessionComplete = null;
    this.loginTipTimer = null;
  }

  ensureUserId() {
    let userId = os.storage.get(StorageKeys.userId);
    if (!userId) {
      userId = generateUUID();
      os.storage.set(StorageKeys.userId, userId);
    }
    return userId;
  }

  setupProfileUpdateListener() {
    os.events.on(BusEvents.PROFILE_UPDATED, (data) => {
      this.handleProfileUpdate(data);
    });
  }

  async handleProfileUpdate(data) {
    const { userId, name, avatar } = data;

    const existingIndex = this.userHistory.findIndex(
      (u) => u.key === userId || u.userId === userId,
    );
    if (existingIndex >= 0) {
      this.userHistory[existingIndex].name = name;
      this.userHistory[existingIndex].avatar = avatar;
      this.saveUserHistory();
    }

    if (this.container) {
      const carousel = this.container.querySelector("#user-carousel-row");
      if (carousel) {
        carousel.innerHTML = await this.renderUserCarousel();
        this.bindCarouselTileEvents();
      }
    }
  }

  loadUserHistory() {
    try {
      const history = os.storage.get(StorageKeys.userHistory);
      if (!history) return [];

      let needsMigration = false;

      const migratedHistory = history.map((user) => {
        if (!user.userId) {
          needsMigration = true;
          const id = user.key || generateUUID();
          return {
            ...user,
            userId: id,
            key: id,
          };
        }
        return user;
      });

      if (needsMigration) {
        this.userHistory = migratedHistory;
        this.saveUserHistory();
      }

      return migratedHistory;
    } catch (e) {
      return [];
    }
  }

  saveUserHistory() {
    try {
      os.storage.set(StorageKeys.userHistory, this.userHistory);
    } catch (e) {}
  }

  addToUserHistory(session) {
    const userKey = session.key || this.ensureUserId();
    const existingIndex = this.userHistory.findIndex(
      (u) => u.key === userKey || u.userId === userKey,
    );
    const userEntry = {
      userId: userKey,
      name: session.name,
      key: userKey,
      avatar: session.avatar,
      lastLogin: Date.now(),
    };

    if (existingIndex >= 0) {
      this.userHistory[existingIndex] = userEntry;
    } else {
      this.userHistory.unshift(userEntry);
    }

    this.userHistory = this.userHistory.slice(0, 5);
    this.saveUserHistory();
  }

  async showLogin() {
    const seoOverlay = $("#seo-overlay");
    if (seoOverlay && !seoOverlay.classList.contains("hidden")) {
      return new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          if (seoOverlay.classList.contains("hidden")) {
            observer.disconnect();
            this.startLogin().then(resolve);
          }
        });
        observer.observe(seoOverlay, {
          attributes: true,
          attributeFilter: ["class"],
        });
      });
    }
    return this.startLogin();
  }

  async startLogin() {
    const lastLaunch = os.storage.get(StorageKeys.lastLaunchTime);
    const now = Date.now();
    os.storage.set(StorageKeys.lastLaunchTime, now.toString());

    const urlParams = new URLSearchParams(window.location.search);
    const steamParam = urlParams.get("steam");
    const deckParam = urlParams.get("deck");
    const redParam = urlParams.has("red");
    const directBoot = steamParam || deckParam || redParam;
    if (directBoot) this.skipSetup = true;

    if (directBoot) {
      if (deckParam) this.selectedSession = "Yuki Deck Mode";
      if (redParam) this.selectedSession = "Yuki Desktop(Default)";

      this.currentSession = {
        name: os.storage.get(StorageKeys.username) || "Guest",
        key: os.storage.get(StorageKeys.userId) || this.ensureUserId(),
        avatar:
          os.storage.get(StorageKeys.profilePicture) || PREDEFINED_AVATARS[0],
      };
      await this.initializeSession();
      return;
    }

    const autoLogin = os.storage.get(StorageKeys.autoLogin);

    if (this.selectedSession === "Yuki Deck Mode") {
      if (autoLogin && os.storage.get(StorageKeys.username)) {
        this.currentSession = {
          name: os.storage.get(StorageKeys.username) || "Guest",
          key: os.storage.get(StorageKeys.userId) || this.ensureUserId(),
          avatar:
            os.storage.get(StorageKeys.profilePicture) || PREDEFINED_AVATARS[0],
        };
        setDeckBootVideoSkip(true);
        await this.initializeSession();
        return;
      }
      return new Promise(async (resolve) => {
        await this.createSessionUI("login", resolve);
      });
    }

    if (autoLogin) {
      const savedName = os.storage.get(StorageKeys.username);
      if (savedName) {
        this.currentSession = {
          name: savedName,
          key: os.storage.get(StorageKeys.userId) || this.ensureUserId(),
          avatar:
            os.storage.get(StorageKeys.profilePicture) || PREDEFINED_AVATARS[0],
        };
        await this.initializeSession();
        return;
      }
    }

    return new Promise(async (resolve) => {
      await this.createSessionUI("login", resolve);
    });
  }

  async createSessionUI(state, onComplete) {
    if ($("#session-overlay")) return;

    this.sessionState = state;
    this.onSessionComplete = onComplete;
    this.container = createElement("div");
    this.container.id = "session-overlay";
    this.container.className = "session-overlay";

    const now = new Date();
    const timeStr = this.formatLoginClock(now);
    const dateStr = now.toLocaleDateString([], {
      weekday: "long",
      month: this.selectedSession === "Yuki Windows 11" ? "long" : "short",
      day: "numeric",
    });

    const lastUsername = os.storage.get(StorageKeys.username) || "";
    const lastAvatarRef =
      os.storage.get(StorageKeys.profilePicture) || PREDEFINED_AVATARS[0];
    const displayName = lastUsername || "Guest";
    const userId = this.ensureUserId();

    this.userHistory = this.loadUserHistory();

    const primaryUser = {
      name: displayName,
      key: userId,
      avatar: lastAvatarRef,
      userId: userId,
    };

    const allUsers =
      this.userHistory.length > 0 ? this.userHistory : [primaryUser];
    const selectedKey =
      this.userHistory.length > 0 ? this.userHistory[0].key : primaryUser.key;
    this.selectedUser =
      allUsers.find((u) => u.key === selectedKey) || allUsers[0];

    this.container.innerHTML = `
      <div class="session-wallpaper"></div>
      <div class="session-background"></div>
      <div class="session-content${state === "locked" ? "" : " extra-hidden"}">
        <div class="session-brand">YukiOS</div>
        <div class="session-clock-block">
          <div class="session-time">${timeStr}</div>
          <div class="session-date">${dateStr}</div>
        </div>

        <div class="session-extra">
        <div class="session-support-btn" id="session-support-btn" title="Support YukiOS">
          <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/emotes/face-smile.svg" class="papirus-icon papirus-icon--22" alt="" />
        </div>
        <a class="session-github-btn" href="https://github.com/Reeyuki/YukiOS" target="_blank" rel="noopener" title="Star Us On Github">
          <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/github.svg" class="papirus-icon papirus-icon--22" alt="" />
        </a>
        <a class="session-discord-btn" href="https://discord.gg/wufbWFwr4G" target="_blank" rel="noopener" title="Join Discord">
          <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/discord.svg" class="papirus-icon papirus-icon--22" alt="" />
        </a>
        <div class="session-status-widget" id="session-status-widget">
          <button class="session-status-toggle" id="session-status-toggle" title="System status" type="button">
            <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/help-about.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
            <span>Status</span>
            <span class="session-status-count" id="session-status-count"><i class="fas fa-users"></i><span id="session-status-count-value">--</span></span>
            <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/go-down.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono session-status-chevron" alt="" />
          </button>
          <div class="session-status-panel" id="session-status-panel">
            <div class="status-info-row">
              <span class="status-info-label">Version</span>
              <span class="status-info-value">YukiOS ${YUKIOS_VERSION}</span>
            </div>
            <div class="status-info-row">
              <span class="status-info-label">Build</span>
              <span class="status-info-value">${__GIT_COMMIT__}</span>
            </div>
            <div class="status-info-row">
              <span class="status-info-label">Uptime</span>
              <span class="status-info-value" id="uptime-display">0s</span>
            </div>
            <div class="status-block" data-block="online">
              <div class="status-divider"></div>
              <div class="online-users-count"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/system-users.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" /><span id="online-users-count">--</span> online</div>
            </div>
            <div class="status-block" data-block="live">
              <div class="status-divider"></div>
              <button type="button" class="session-live-toggle" id="session-activity-toggle">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/preferences-desktop-gaming.svg" class="papirus-icon papirus-icon--22" alt="" />
                <span>Live Activity</span>
              </button>
              <div class="session-activity-panel" id="session-activity-panel">
                <div class="session-activity-loading">Loading...</div>
              </div>
            </div>
            <div class="status-block" data-block="news">
              <div class="status-divider"></div>
              <div class="status-section-title">What's New</div>
              <div class="session-news-list" id="session-news-list"></div>
            </div>
          </div>
        </div>
        <div class="user-carousel-row" id="user-carousel-row"></div>

        <div class="login-center-panel">
          <button class="action-button" id="action-button">
            ${this.getActionButtonText()}
          </button>

          <div class="system-actions-row">
            <button class="system-icon" id="power-btn" title="Shutdown">
              <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/system-shutdown.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
            </button>
            <button class="system-icon" id="restart-btn" title="Restart">
              <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/view-refresh.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
            </button>
            <button class="system-icon" id="sleep-btn" title="Sleep">
              <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/system-suspend.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
            </button>
          </div>

          ${
            state !== "locked"
              ? `
          <div class="remember-me-row" id="remember-me-row">
            <label class="remember-me-label">
              <input type="checkbox" class="remember-me-checkbox" id="remember-checkbox" ${os.storage.get(StorageKeys.autoLogin) ? "checked" : ""}>
              <span class="remember-me-checkmark"></span>
              Remember me
            </label>
          </div>
          `
              : ""
          }
        </div>

        <div class="login-tip" id="login-tip">
          <i class="fas fa-lightbulb" aria-hidden="true"></i>
          <span class="login-tip-text" id="login-tip-text"></span>
          <button class="login-tip-close" id="login-tip-close" title="Dismiss tip" type="button">
            <i class="fas fa-times" aria-hidden="true"></i>
          </button>
        </div>

        <div class="session-selector" id="session-selector">
          <div class="session-modes" id="session-modes">
            <div class="session-modes-grid">
              <button type="button" class="session-mode-btn" data-mode="reset">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/48x48/status/weather-snow.svg" class="papirus-icon papirus-icon--32" alt="" />
                <span>YukiOS</span>
              </button>
              <button type="button" class="session-mode-btn" data-mode="mac">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/apple-music.svg" class="papirus-icon papirus-icon--32" alt="" />
                <span>Mac</span>
              </button>
              <button type="button" class="session-mode-btn" data-mode="chromeos">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/google-chrome.svg" class="papirus-icon papirus-icon--32" alt="" />
                <span>Chrome OS</span>
              </button>
              <button type="button" class="session-mode-btn" data-mode="tiling">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/view-grid.svg" class="papirus-icon papirus-icon--32 papirus-icon--mono" alt="" />
                <span>Tiling</span>
              </button>
              <button type="button" class="session-mode-btn" data-mode="steamdeck">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/steam.svg" class="papirus-icon papirus-icon--32" alt="" />
                <span>Deck</span>
              </button>
              ${`<button type="button" class="session-mode-btn" data-mode="win11">
                <i class="fab fa-windows" aria-hidden="true"></i>
                <span>Windows 11</span>
              </button>`}
              <button type="button" class="session-mode-btn" data-mode="3d">
                <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/kjumpingcube.svg" class="papirus-icon papirus-icon--32" alt="" />
                <span>3D Fps Game</span>
              </button>
            </div>
          </div>
        </div>

        <div class="session-electron-banner" id="session-electron-banner">
          <button class="session-electron-banner__close" id="electron-banner-close" aria-label="Dismiss" title="Dismiss">
            <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/window-close.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
          </button>
          <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/edit-download.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
          <span><strong>YukiOS desktop app</strong> Persistent storage, system tray, remote desktop, and faster performance.</span>
          <div class="electron-banner-actions">
            <span class="electron-download-link" id="electron-download-btn"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/edit-download.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" /> Download</span>
            <a href="https://github.com/reeyuki/yukios/releases" target="_blank" class="electron-releases-link">View all releases</a>
          </div>
        </div>
        <a href="/features.html" class="session-features-link">Explore Features</a>
        </div>
        <button class="session-settings-btn" id="session-settings-btn" title="Login settings" type="button">
          <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/configure.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
        </button>
      </div>

      <div class="avatar-edit-modal" id="avatar-edit-modal" style="display: none;">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Edit Avatar</h3>
            <button class="modal-close" id="avatar-modal-close">
              <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/window-close.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
            </button>
          </div>
          <div class="modal-body">
            <div class="avatar-grid" id="avatar-grid">
              ${PREDEFINED_AVATARS.map(
                (url) => `
                <div class="avatar-tile ${url === this.selectedUser.avatar ? "active" : ""}" data-url="${url}">
                  <img src="${url}" alt="Avatar" loading="lazy">
                </div>
              `,
              ).join("")}
            </div>
        </div>
      </div>
      </div>

      <div class="session-settings-modal" id="session-settings-modal">
        <div class="modal-content session-settings-content">
          <div class="modal-header">
            <h3>Login Screen</h3>
            <button class="modal-close" id="session-settings-close">
              <img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/window-close.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" />
            </button>
          </div>
          <div class="modal-body">
            <div class="settings-card">
              <div class="settings-card-header"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/media-playback-start.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" /> Boot Animation</div>
              <div class="boot-anim-grid" id="boot-anim-grid"></div>
            </div>
            <div class="settings-card">
              <div class="settings-card-header"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/preferences-system-time.svg" class="papirus-icon papirus-icon--22" alt="" /> Clock</div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">12-Hour Format</span>
                  <span class="settings-label-desc">Show times as 1:30 PM instead of 13:30</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-clock-12h />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">24-Hour Format</span>
                  <span class="settings-label-desc">Show times as 13:30</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-clock-24h />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
            </div>

            <div class="settings-card">
              <div class="settings-card-header"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/utilities-tweak-tool.svg" class="papirus-icon papirus-icon--22" alt="" /> Session Modes</div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">YukiOS</span>
                  <span class="settings-label-desc">Default desktop session</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-mode-toggle="reset" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Mac</span>
                  <span class="settings-label-desc">macOS-style dock and menus</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-mode-toggle="mac" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Chrome OS</span>
                  <span class="settings-label-desc">ChromeOS-style shell</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-mode-toggle="chromeos" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Tiling</span>
                  <span class="settings-label-desc">Window tiling manager layout</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-mode-toggle="tiling" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">3D Fps Game</span>
                  <span class="settings-label-desc">First-person game mode</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-mode-toggle="3d" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Yuki Deck</span>
                  <span class="settings-label-desc">Fullscreen handheld gaming shell</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-mode-toggle="steamdeck" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
            </div>

            <div class="settings-card">
              <div class="settings-card-header"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/utilities-system-monitor.svg" class="papirus-icon papirus-icon--22" alt="" /> Status Panel</div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Online Count</span>
                  <span class="settings-label-desc">Show users currently online</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-section-toggle="online" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Live Activity</span>
                  <span class="settings-label-desc">Show live session activity</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-section-toggle="live" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">What's New</span>
                  <span class="settings-label-desc">Show recent news updates</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-section-toggle="news" />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
            </div>

            <div class="settings-card">
              <div class="settings-card-header"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/system-users.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" /> Community</div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Social Buttons</span>
                  <span class="settings-label-desc">Show support, GitHub, and Discord</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-social-toggle />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
            </div>

            <div class="settings-card">
              <div class="settings-card-header"><img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/edit-download.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" /> Desktop App</div>
              <div class="settings-row">
                <div class="settings-label-group">
                  <span class="settings-label-title">Show Download Banner</span>
                  <span class="settings-label-desc">Promote the desktop build on login</span>
                </div>
                <label class="settings-toggle">
                  <input type="checkbox" data-banner-toggle />
                  <span class="settings-track"><span class="settings-thumb"></span></span>
                </label>
              </div>
            </div>
          </div>

    `;

    document.body.appendChild(this.container);

    const electronBanner = this.container.querySelector(
      "#session-electron-banner",
    );
    if (
      electronBanner &&
      (typeof window.electronAPI !== "undefined" ||
        os.storage.get(StorageKeys.electronBannerDismissed))
    ) {
      electronBanner.style.display = "none";
    } else if (electronBanner) {
      const closeBtn = electronBanner.querySelector("#electron-banner-close");
      if (closeBtn) {
        closeBtn.addEventListener("click", () => {
          os.storage.set(StorageKeys.electronBannerDismissed, true);
          electronBanner.style.display = "none";
        });
      }
    }

    const carouselRow = this.container.querySelector("#user-carousel-row");
    if (carouselRow) {
      carouselRow.innerHTML = await this.renderUserCarousel();
    }

    const newsList = this.container.querySelector("#session-news-list");
    if (newsList) {
      newsList.innerHTML = this.renderRecentNews();
    }

    this.applySessionPreferences();
    this.bindSettingsEvents();

    await this.applySessionWallpaper(this.container);
    await this.applySessionModeUI();
    await this.bindSessionEvents(onComplete);
    this.startClock();
    this.startUptimeCounter();
    this.disableContextMenu();
    this.setupDragVisibility();
    this.fetchOnlineUsersCount();
    this.startOnlineUsersPolling();
    this.initSessionActivity();
    this.startSessionActivityPolling();
  }

  async renderUserCarousel() {
    const users =
      this.userHistory.length > 0 ? this.userHistory : [this.selectedUser];
    const renderedUsers = await Promise.all(
      users.map(async (user) => {
        const isSelected = user.key === this.selectedUser?.key;
        const avatarUrl = await resolveAvatarUrl(
          user.avatar,
          PREDEFINED_AVATARS[0],
        );
        return `
        <div class="user-carousel-tile ${isSelected ? "selected" : ""}"
             data-key="${user.key}" data-name="${user.name}" data-avatar="${user.avatar}" data-user-id="${user.userId || user.key}">
          <div class="carousel-avatar-wrap">
            <img src="${avatarUrl}" alt="${user.name}" loading="lazy">
          </div>
          <span>${user.name}</span>
        </div>
      `;
      }),
    );

    return renderedUsers.join("");
  }

  getActionButtonText() {
    if (this.sessionState === "locked") return "Unlock";
    if (this.sessionState === "login") {
      return this.selectedUser ? "Sign in" : "Select User";
    }
    return "Start Session";
  }

  updateActionButtonText() {
    const actionBtn = this.container?.querySelector("#action-button");
    if (actionBtn) {
      actionBtn.innerHTML = this.getActionButtonText();
    }
  }

  async signInAndExit() {
    if (this.sessionState === "locked") {
      this.unlockSession();
      if (this.onSessionComplete) this.onSessionComplete(this.currentSession);
      return;
    }
    if (!this.selectedUser) return;
    this.currentSession = {
      name: this.selectedUser.name,
      key: this.selectedUser.key,
      avatar: this.selectedUser.avatar,
    };
    setDeckBootVideoSkip(false);
    if (this.selectedSession !== "Yuki Windows 11") {
      playSfx(SystemSfx.STARTUP);
    }
    await this.initializeSession();
    this.stopLoginTips();
    this.container.classList.add("exit");
    await new Promise((resolve) => setTimeout(resolve, 500));
    this.container.remove();
    this.enableContextMenu();
    if (this.keyboardHandler) {
      document.removeEventListener("keydown", this.keyboardHandler);
      this.keyboardHandler = null;
    }
    if (this.onSessionComplete) this.onSessionComplete(this.currentSession);
  }

  async quickLaunch(appId) {
    if (this.signingIn) return;
    const resolvedId = resolveAppId(appId);
    if (!resolvedId) return;
    this.signingIn = true;
    try {
      await this.signInAndExit();
    } catch (e) {
      console.error("Session init failed:", e);
    } finally {
      this.signingIn = false;
    }
    setTimeout(() => {
      os.app.launch(resolvedId).catch(() => {});
    }, 800);
  }

  renderUserTile(user) {
    const lastLoginDate = new Date(user.lastLogin);
    const timeAgo = this.formatTimeAgo(lastLoginDate);

    return `
      <div class="user-history-tile" data-key="${user.key}" data-name="${user.name}" data-avatar="${user.avatar}">
        <img src="${user.avatar}" alt="${user.name}" loading="lazy">
        <div class="user-info">
          <div class="user-name">${user.name}</div>
          <div class="user-last-login">Last seen: ${timeAgo}</div>
        </div>
      </div>
    `;
  }

  formatTimeAgo(date) {
    return timeAgo(date);
  }

  async applySessionWallpaper(container) {
    const wp = await SystemUtilities.getLoginWallpaper();
    let bgEl = container.querySelector(".session-wallpaper");
    const blurOverlay = container.querySelector(".session-background");
    resetWin11LoginWallpaper(container);
    if (!wp) {
      if (bgEl) bgEl.remove();
      if (blurOverlay) blurOverlay.style.display = "";
      return;
    }
    const currentTag = bgEl?.tagName.toLowerCase();
    const needsReplacement =
      !bgEl || currentTag === "div" || wp.isVideo !== (currentTag === "video");
    if (needsReplacement) {
      if (bgEl) bgEl.remove();
      bgEl = wp.isVideo ? createElement("video") : createElement("img");
      bgEl.className = "session-wallpaper";
      container.insertBefore(bgEl, container.firstChild);
    }
    bgEl.src = wp.url;
    if (wp.isVideo) {
      bgEl.autoplay = true;
      bgEl.loop = true;
      bgEl.setAttribute("loop", "");
      bgEl.preload = "auto";
      bgEl.muted = true;
      bgEl.playsInline = true;
      if (!bgEl.dataset.loopGuard) {
        bgEl.dataset.loopGuard = "true";
        bgEl.addEventListener("ended", () => {
          try {
            bgEl.currentTime = 0;
            const p = bgEl.play?.();
            if (p && typeof p.catch === "function") p.catch(() => {});
          } catch {}
        });
      }
    }
    if (blurOverlay) blurOverlay.style.display = "none";
  }

  async applySessionModeUI() {
    if (!this.container) return;
    if (this.sessionState === "locked") return;
    if (this.selectedSession === "Yuki Windows 11") {
      applyWin11LoginWallpaper(this.container);
      if (!isWin11SessionUI(this.container)) {
        const avatarUrl = await resolveAvatarUrl(
          this.selectedUser?.avatar,
          PREDEFINED_AVATARS[0],
        );
        setupWin11SessionUI(this.container, {
          userName: this.selectedUser?.name,
          avatarUrl,
        });
      }
      return;
    }
    unmountWin11SessionUI(this.container);
    await this.applySessionWallpaper(this.container);
  }

  startClock() {
    import("./services/timeWorker.js").then(({ subscribeTimeTick }) => {
      const timeEl = this.container?.querySelector(".session-time");
      if (!timeEl) return;
      const update = (data) => {
        if (!this.container) {
          unsub();
          return;
        }
        timeEl.textContent = this.formatLoginClock(new Date(data.timestamp));
      };
      const unsub = subscribeTimeTick(update);
      this.timeWorkerUnsub = unsub;
    });
  }

  startUptimeCounter() {
    this.uptimeInterval = setInterval(() => {
      if (isReducedActivity()) return;
      if (!this.container) {
        clearInterval(this.uptimeInterval);
        return;
      }
      const uptimeEl = this.container.querySelector("#uptime-display");
      if (uptimeEl) {
        const uptime = Date.now() - this.startTime;
        uptimeEl.textContent = this.formatUptime(uptime);
      }
    }, 1000);
  }

  formatLoginClock(date) {
    const use24h = os.storage.get(StorageKeys.loginClock24h) !== "false";
    return date.toLocaleTimeString("en-US", {
      hour12: !use24h,
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  loadSessionPrefs() {
    const sections = os.storage.get(StorageKeys.sessionSectionVisibility) || {};
    const modes = os.storage.get(StorageKeys.sessionModeVisibility) || {};
    const showSocial =
      os.storage.get(StorageKeys.sessionShowSocial) !== "false";
    const showBanner =
      os.storage.get(StorageKeys.sessionShowBanner) !== "false";
    return {
      sections: {
        online: sections.online !== false,
        live: sections.live !== false,
        news: sections.news !== false,
      },
      modes: {
        reset: modes.reset !== false,
        mac: modes.mac !== false,
        chromeos: modes.chromeos !== false,
        tiling: modes.tiling !== false,
        "3d": modes["3d"] !== false,
        steamdeck: modes.steamdeck !== false,
        win11: modes.win11 !== false,
      },
      showSocial,
      showBanner,
    };
  }

  applySessionPreferences() {
    if (!this.container) return;
    const prefs = this.loadSessionPrefs();

    [
      "session-support-btn",
      "session-github-btn",
      "session-discord-btn",
    ].forEach((cls) => {
      const el = this.container.querySelector(`.${cls}`);
      if (el) el.style.display = prefs.showSocial ? "" : "none";
    });

    ["online", "live", "news"].forEach((block) => {
      const el = this.container.querySelector(
        `.status-block[data-block="${block}"]`,
      );
      if (el) el.hidden = !prefs.sections[block];
    });

    this.container
      .querySelectorAll("#session-modes .session-mode-btn")
      .forEach((btn) => {
        btn.style.display = prefs.modes[btn.dataset.mode] ? "" : "none";
      });

    const banner = this.container.querySelector("#session-electron-banner");
    if (banner) {
      const dismissed = os.storage.get(StorageKeys.electronBannerDismissed);
      const inElectron = typeof window.electronAPI !== "undefined";
      banner.style.display =
        !prefs.showBanner || dismissed || inElectron ? "none" : "";
    }
  }

  bindSettingsEvents() {
    const container = this.container;
    if (!container) return;

    const gearBtn = container.querySelector("#session-settings-btn");
    if (!gearBtn) return;
    gearBtn.addEventListener("click", () => this.openSettingsModal());

    const modal = container.querySelector("#session-settings-modal");
    if (modal) this.bindSettingsModalEvents(modal);
  }

  openSettingsModal() {
    const container = this.container;
    if (!container) return;
    let modal = container.querySelector("#session-settings-modal");
    if (!modal) {
      modal = this.settingsModalEl;
      if (!modal) return;
      container.appendChild(modal);
    }
    modal.classList.add("open");
    this.renderBootAnimGrid(modal);
    this.syncSettingsUI();
    this.settingsModalEscHandler = (e) => {
      if (e.key === "Escape") this.closeSettingsModal();
    };
    document.addEventListener("keydown", this.settingsModalEscHandler, true);
  }

  closeSettingsModal() {
    const modal = this.container?.querySelector("#session-settings-modal");
    this.destroyBootAnimPreviews(modal);
    if (this.settingsModalEscHandler) {
      document.removeEventListener(
        "keydown",
        this.settingsModalEscHandler,
        true,
      );
      this.settingsModalEscHandler = null;
    }
    if (!modal) return;
    modal.classList.remove("open");
    this.settingsModalEl = modal;
    modal.remove();
  }

  destroyBootAnimPreviews(modal) {
    if (this.bootMiniTls)
      this.bootMiniTls.forEach((tl) => tl.kill && tl.kill());
    this.bootMiniTls = [];
    const grid = modal?.querySelector("#boot-anim-grid");
    if (grid) grid.innerHTML = "";
  }

  bindSettingsModalEvents(modal) {
    const container = this.container;

    const closeBtn = modal.querySelector("#session-settings-close");
    if (closeBtn)
      closeBtn.addEventListener("click", () => this.closeSettingsModal());
    modal.addEventListener("click", (e) => {
      if (e.target === modal) this.closeSettingsModal();
    });

    ["data-clock-12h", "data-clock-24h"].forEach((attr) => {
      const cb = modal.querySelector(`[${attr}]`);
      if (!cb) return;
      cb.addEventListener("change", () => {
        const use24h = attr === "data-clock-24h";
        os.storage.set(StorageKeys.loginClock24h, use24h ? "true" : "false");
        this.syncSettingsUI();
        const timeEl = container.querySelector(".session-time");
        if (timeEl) timeEl.textContent = this.formatLoginClock(new Date());
      });
    });

    modal.querySelectorAll("[data-mode-toggle]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const modes = os.storage.get(StorageKeys.sessionModeVisibility) || {};
        modes[cb.dataset.modeToggle] = cb.checked;
        os.storage.set(StorageKeys.sessionModeVisibility, modes);
        this.applySessionPreferences();
      });
    });

    modal.querySelectorAll("[data-section-toggle]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const sections =
          os.storage.get(StorageKeys.sessionSectionVisibility) || {};
        sections[cb.dataset.sectionToggle] = cb.checked;
        os.storage.set(StorageKeys.sessionSectionVisibility, sections);
        this.applySessionPreferences();
      });
    });

    const socialCb = modal.querySelector("[data-social-toggle]");
    if (socialCb) {
      socialCb.addEventListener("change", () => {
        os.storage.set(
          StorageKeys.sessionShowSocial,
          socialCb.checked ? "true" : "false",
        );
        this.applySessionPreferences();
      });
    }

    const bannerCb = modal.querySelector("[data-banner-toggle]");
    if (bannerCb) {
      bannerCb.addEventListener("change", () => {
        os.storage.set(
          StorageKeys.sessionShowBanner,
          bannerCb.checked ? "true" : "false",
        );
        if (bannerCb.checked) {
          os.storage.remove(StorageKeys.electronBannerDismissed);
        }
        this.applySessionPreferences();
      });
    }
  }

  renderBootAnimGrid(modal) {
    const grid = modal.querySelector("#boot-anim-grid");
    if (!grid) return;
    if (this.bootMiniTls)
      this.bootMiniTls.forEach((tl) => tl.kill && tl.kill());
    this.bootMiniTls = [];
    const savedId = os.storage.get(StorageKeys.selectedBootAnimation) || "";
    const brandLetters = "YukiOS"
      .split("")
      .map((ch) => `<span class="boot-letter">${ch}</span>`)
      .join("");
    const miniStage = `
      <div class="boot-mini-stage">
        <div class="boot-logo-wrap">
          <img class="boot-logo" src="${logoImg}" alt="" />
          <div class="boot-brand">${brandLetters}</div>
          <div class="boot-version">preview</div>
        </div>
      </div>`;
    const tiles = [
      { id: "", label: "Random" },
      ...BOOT_ANIMATIONS.map((a) => ({ id: a.id, label: a.label })),
    ];
    grid.innerHTML = tiles
      .map(
        (t) => `
        <button type="button" class="boot-anim-tile${t.id === savedId || (!t.id && !savedId) ? " active" : ""}" data-boot-anim="${t.id}">
          ${t.id ? miniStage : `<div class="boot-mini-stage boot-mini-random"><span class="boot-letter">?</span></div>`}
          <span class="boot-anim-name">${t.label}</span>
          <span class="boot-anim-hint">Preview and apply</span>
        </button>`,
      )
      .join("");
    grid.querySelectorAll("[data-boot-anim]").forEach((tile) => {
      const id = tile.dataset.bootAnim;
      if (id) {
        const anim = BOOT_ANIMATIONS.find((a) => a.id === id);
        const stage = tile.querySelector(".boot-mini-stage");
        if (anim && stage) {
          try {
            const extEls = anim.createExtra
              ? anim.createExtra(stage) || {}
              : {};
            const els = {
              overlay: stage,
              container: stage.querySelector(".boot-logo-wrap"),
              logo: stage.querySelector(".boot-logo"),
              letters: Array.from(stage.querySelectorAll(".boot-letter")),
              version: stage.querySelector(".boot-version"),
              extEls,
            };
            anim.setup(els);
            const loop = gsap.timeline({
              repeat: -1,
              repeatDelay: 0.9,
              onRepeat: () => anim.setup(els),
            });
            anim.show(loop, els);
            this.bootMiniTls.push(loop);
          } catch {}
        }
      }
      tile.addEventListener("click", () => {
        if (id) os.storage.set(StorageKeys.selectedBootAnimation, id);
        else os.storage.remove(StorageKeys.selectedBootAnimation);
        grid.querySelectorAll("[data-boot-anim]").forEach((el) => {
          el.classList.toggle("active", el.dataset.bootAnim === id);
        });
        runLoopingBootPreview(pickAnimation(id || undefined));
      });
    });
  }

  syncSettingsUI() {
    const modal = this.container?.querySelector("#session-settings-modal");
    if (!modal) return;
    const prefs = this.loadSessionPrefs();

    const clock12 = modal.querySelector("[data-clock-12h]");
    const clock24 = modal.querySelector("[data-clock-24h]");
    if (clock12 && clock24) {
      const use24h = os.storage.get(StorageKeys.loginClock24h) !== "false";
      clock12.checked = !use24h;
      clock24.checked = use24h;
    }

    modal.querySelectorAll("[data-mode-toggle]").forEach((cb) => {
      cb.checked = prefs.modes[cb.dataset.modeToggle];
    });
    modal.querySelectorAll("[data-section-toggle]").forEach((cb) => {
      cb.checked = prefs.sections[cb.dataset.sectionToggle];
    });
    const socialCb = modal.querySelector("[data-social-toggle]");
    if (socialCb) socialCb.checked = prefs.showSocial;
    const bannerCb = modal.querySelector("[data-banner-toggle]");
    if (bannerCb) bannerCb.checked = prefs.showBanner;
    const savedId = os.storage.get(StorageKeys.selectedBootAnimation) || "";
    modal.querySelectorAll("[data-boot-anim]").forEach((el) => {
      el.classList.toggle("active", el.dataset.bootAnim === savedId);
    });
  }

  formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  renderRecentNews() {
    return groupNewsByDay(getRecentNews(12))
      .map(
        (group) => `
          <div class="session-news-day">
            ${group.date ? `<div class="session-news-date">${group.date}</div>` : ""}
            ${group.updates
              .map(
                (update) => `
          <div class="session-news-update">
            ${(update.sections || [])
              .flatMap((section) => section.items || [])
              .slice(0, 3)
              .map(
                ([icon, title, desc]) => `
                  <div class="session-news-item">
                    <div class="session-news-item-icon" aria-hidden="true">
                      <i class="fas ${icon}"></i>
                    </div>
                    <div class="session-news-item-body">
                      <div class="session-news-item-title">${title}</div>
                      <div class="session-news-item-desc">${desc}</div>
                    </div>
                  </div>
                `,
              )
              .join("")}
          </div>
        `,
              )
              .join("")}
          </div>
        `,
      )
      .join("");
  }

  async fetchOnlineUsersCount() {
    try {
      const stats = await fetchLiveStats();
      if (stats && stats.active_users_5min !== undefined) {
        const el = this.container?.querySelector("#online-users-count");
        if (el) el.textContent = stats.active_users_5min;
        const badge = this.container?.querySelector("#session-status-count");
        const badgeValue = this.container?.querySelector(
          "#session-status-count-value",
        );
        if (badgeValue) badgeValue.textContent = stats.active_users_5min;
        if (badge) badge.classList.add("has-data");
      }
    } catch {}
  }

  startOnlineUsersPolling() {
    if (this.onlineUsersStop) this.onlineUsersStop();
    this.onlineUsersStop = createAdaptiveInterval(
      () => {
        this.fetchOnlineUsersCount();
      },
      60000,
      300000,
    );
  }

  async loadSessionActivity() {
    const panel = this.container?.querySelector("#session-activity-panel");
    if (!panel) return;

    const stats = await fetchLiveStats();
    if (!this.container || !panel.isConnected) return;
    try {
      const { renderLiveStats } = await import("./shared/liveStats.js");
      renderLiveStats(stats, panel, {
        showStats: false,
        onAppClick: (appId) => this.quickLaunch(appId),
      });
    } catch {}
  }

  initSessionActivity() {
    this.loadSessionActivity();
  }

  startSessionActivityPolling() {
    if (this.sessionActivityStop) this.sessionActivityStop();
    this.sessionActivityStop = createAdaptiveInterval(
      () => {
        this.loadSessionActivity();
      },
      60000,
      300000,
    );
  }

  disableContextMenu() {
    this.contextMenuHandler = (e) => e.preventDefault();
    document.addEventListener("contextmenu", this.contextMenuHandler);
  }

  enableContextMenu() {
    if (this.contextMenuHandler) {
      document.removeEventListener("contextmenu", this.contextMenuHandler);
      this.contextMenuHandler = null;
    }
  }

  async bindSessionEvents(onComplete) {
    const actionBtn = this.container.querySelector("#action-button");
    const powerBtn = this.container.querySelector("#power-btn");
    const restartBtn = this.container.querySelector("#restart-btn");
    const sleepBtn = this.container.querySelector("#sleep-btn");
    const avatarModal = this.container.querySelector("#avatar-edit-modal");
    const avatarModalClose = this.container.querySelector(
      "#avatar-modal-close",
    );
    const avatarGrid = this.container.querySelector("#avatar-grid");

    const statusWidget = this.container.querySelector("#session-status-widget");
    const statusToggle = this.container.querySelector("#session-status-toggle");
    if (statusWidget && statusToggle) {
      statusToggle.addEventListener("click", () => {
        const open = !statusWidget.classList.contains("open");
        statusWidget.classList.toggle("open", open);
        statusToggle.classList.toggle("open", open);
        if (open) this.loadSessionActivity();
      });
    }

    let selectedAvatar = this.selectedUser.avatar;

    const handleAction = async () => {
      if (actionBtn.disabled) return;
      if (this.signingIn) return;

      if (this.sessionState !== "locked") {
        if (!this.selectedUser) return;
        actionBtn.disabled = true;
        actionBtn.innerHTML = `Signing in... <i class="fas fa-spinner fa-spin"></i>`;
      }

      this.signingIn = true;
      try {
        await this.signInAndExit();
      } catch (e) {
        console.error("Session init failed:", e);
        actionBtn.disabled = false;
        actionBtn.innerHTML = `Sign in`;
        os.dialog.alert("Session Error", e?.message || String(e));
      } finally {
        this.signingIn = false;
      }
    };

    actionBtn.addEventListener("click", handleAction);

    if (this.sessionState === "locked" && modeManager.isActive(MODES.WIN11)) {
      const avatarUrl = await resolveAvatarUrl(
        this.selectedUser?.avatar,
        PREDEFINED_AVATARS[0],
      );
      setupWin11SessionUI(this.container, {
        locked: true,
        userName: this.selectedUser?.name,
        avatarUrl,
        onSignIn: handleAction,
      });
    }

    this.container.addEventListener("click", (e) => {
      if (e.target.closest("#avatar-edit-btn")) {
        avatarModal.style.display = "flex";
      }
    });

    avatarModalClose.addEventListener("click", () => {
      avatarModal.style.display = "none";
    });

    avatarModal.addEventListener("click", (e) => {
      if (e.target === avatarModal) {
        avatarModal.style.display = "none";
      }
    });

    avatarGrid.addEventListener("click", async (e) => {
      const tile = e.target.closest(".avatar-tile");
      if (!tile) return;

      avatarGrid
        .querySelectorAll(".avatar-tile")
        .forEach((t) => t.classList.remove("active"));
      tile.classList.add("active");
      selectedAvatar = tile.dataset.url;

      this.selectedUser.avatar = selectedAvatar;
      await this.selectCarouselUser(
        this.selectedUser.key,
        this.selectedUser.name,
        selectedAvatar,
      );
      avatarModal.style.display = "none";
    });

    const rememberCheckbox = this.container.querySelector("#remember-checkbox");
    if (rememberCheckbox) {
      rememberCheckbox.addEventListener("change", () => {
        if (rememberCheckbox.checked) {
          os.storage.set(StorageKeys.autoLogin, "true");
        } else {
          os.storage.remove(StorageKeys.autoLogin);
        }
      });
    }

    powerBtn.addEventListener("click", async () => {
      if (await os.dialog.confirm("Shutdown", `Shut down YukiOS?`)) {
        playSfx(SystemSfx.SHUTDOWN);
        window.close();
      }
    });

    restartBtn.addEventListener("click", async () => {
      if (await os.dialog.confirm("Restart", `Restart YukiOS?`)) {
        playSfx(SystemSfx.SHUTDOWN);
        location.reload();
      }
    });

    sleepBtn.addEventListener("click", () => {
      this.enterSleepMode();
    });

    const sessionModes = this.container.querySelectorAll(
      "#session-modes .session-mode-btn",
    );
    const modeToSession = {
      reset: "Yuki Desktop(Default)",
      mac: "Yuki Mac Desktop",
      chromeos: "Yuki Chrome OS",
      tiling: "Yuki Tiling VM",
      "3d": "Yuki 3D Desktop",
      steamdeck: "Yuki Deck Mode",
      win11: "Yuki Windows 11",
    };
    const sessionToMode = {
      "Yuki Desktop(Default)": "reset",
      "Yuki Mac Desktop": "mac",
      "Yuki Chrome OS": "chromeos",
      "Yuki Tiling VM": "tiling",
      "Yuki 3D Desktop": "3d",
      "Yuki Deck Mode": "steamdeck",
      "Yuki Windows 11": "win11",
      tiling: "tiling",
    };
    const activeMode = sessionToMode[this.selectedSession] || "reset";
    sessionModes.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === activeMode);
      btn.addEventListener("click", () => {
        this.selectedSession = modeToSession[btn.dataset.mode];
        os.storage.set(StorageKeys.selectedSession, this.selectedSession);
        sessionModes.forEach((b) => b.classList.toggle("active", b === btn));
        this.applySessionModeUI().catch(() => {});
      });
    });
    await this.bindCarouselEvents();

    const electronDownloadBtn = this.container.querySelector(
      "#electron-download-btn",
    );
    if (electronDownloadBtn) {
      electronDownloadBtn.addEventListener("click", () =>
        this.handleElectronDownload(),
      );
    }

    const supportBtn = this.container.querySelector("#session-support-btn");
    if (supportBtn) {
      supportBtn.addEventListener("click", () => {
        import("./donationPopup.js").then(({ showDonationPopup }) =>
          showDonationPopup(),
        );
      });
    }

    this.keyboardHandler = (e) => this.handleKeyboardNav(e, handleAction);
    document.addEventListener("keydown", this.keyboardHandler);
    this.startLoginTips();
  }

  startLoginTips() {
    try {
      this.stopLoginTips();
      const tipText = this.container
        ? this.container.querySelector("#login-tip-text")
        : null;
      const tipBox = this.container
        ? this.container.querySelector("#login-tip")
        : null;
      if (!tipText || !tipBox) return;
      const tipClose = this.container.querySelector("#login-tip-close");
      if (tipClose) {
        tipClose.addEventListener("click", (e) => {
          e.stopPropagation();
          this.dismissLoginTip();
        });
      }
      tipBox.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        showTip();
        this.stopLoginTips();
      });
      const showTip = () => {
        const tip = pickLoginTip();
        tipText.classList.remove("login-tip-enter");
        void tipText.offsetWidth;
        tipText.textContent = "";
        if (typeof tip === "string") {
          tipText.textContent = tip;
        } else {
          tipText.textContent = tip.text + " ";
          const link = createElement("a");
          link.href = tip.linkUrl;
          link.target = "_blank";
          link.rel = "noopener";
          link.className = "login-tip-link";
          link.textContent = tip.linkLabel;
          tipText.append(link);
        }
        tipText.classList.add("login-tip-enter");
      };
      showTip();
      this.loginTipTimer = setInterval(showTip, 8000);
    } catch {}
  }

  stopLoginTips() {
    try {
      if (this.loginTipTimer) {
        clearInterval(this.loginTipTimer);
        this.loginTipTimer = null;
      }
    } catch {}
  }

  dismissLoginTip() {
    try {
      this.stopLoginTips();
      const tipBox = this.container
        ? this.container.querySelector("#login-tip")
        : null;
      if (tipBox) tipBox.classList.add("login-tip-hidden");
    } catch {}
  }

  async handleElectronDownload() {
    const btn = $("#electron-download-btn");
    if (!btn) return;
    const originalText = btn.innerHTML;
    btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Detecting...`;
    btn.style.pointerEvents = "none";
    btn.style.opacity = "0.6";

    try {
      const resp = await fetch(
        "https://api.github.com/repos/reeyuki/yukios/releases/latest",
        {
          headers: { Accept: "application/vnd.github.v3+json" },
        },
      );
      if (!resp.ok) throw new Error(`GitHub API returned ${resp.status}`);
      const release = await resp.json();

      const os = this.detectElectronOS();
      const asset = release.assets.find((a) => {
        const name = a.name.toLowerCase();
        if (os === "win") return name.endsWith(".exe") || name.endsWith(".exe");
        if (os === "mac") return name.endsWith(".dmg");
        if (os === "linux") return name.endsWith(".appimage");
        return false;
      });

      if (!asset) {
        window.open(release.html_url, "_blank");
        return;
      }

      btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Downloading...`;
      const a = createElement("a");
      a.href = asset.browser_download_url;
      a.download = asset.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      btn.innerHTML = `<img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/actions/object-select.svg" class="papirus-icon papirus-icon--22 papirus-icon--mono" alt="" /> Downloaded`;
      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.pointerEvents = "";
        btn.style.opacity = "";
      }, 3000);
    } catch (e) {
      btn.innerHTML = `<img src="https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/status/dialog-warning.svg" class="papirus-icon papirus-icon--22" alt="" /> Failed`;
      setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.pointerEvents = "";
        btn.style.opacity = "";
      }, 3000);
      window.open("https://github.com/reeyuki/yukios/releases", "_blank");
    }
  }

  detectElectronOS() {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes("win") || ua.includes("windows")) return "win";
    if (ua.includes("mac") || ua.includes("darwin")) return "mac";
    if (ua.includes("linux")) return "linux";
    return "win";
  }

  async bindCarouselEvents() {
    await this.bindCarouselTileEvents();

    const carousel = this.container.querySelector("#user-carousel-row");
    const selectedTile = carousel?.querySelector(
      ".user-carousel-tile.selected",
    );
    if (selectedTile) {
      setTimeout(
        () =>
          selectedTile.scrollIntoView({
            behavior: "instant",
            inline: "center",
            block: "nearest",
          }),
        50,
      );
    }
  }

  async bindCarouselTileEvents() {
    const carousel = this.container.querySelector("#user-carousel-row");
    if (!carousel) return;

    carousel.querySelectorAll(".user-carousel-tile").forEach((tile) => {
      tile.addEventListener("click", (e) => {
        const avatarClicked = e.target.closest(".carousel-avatar-wrap");
        const isSelected = tile.classList.contains("selected");

        if (avatarClicked && isSelected) {
          const avatarModal =
            this.container.querySelector("#avatar-edit-modal");
          avatarModal.style.display = "flex";
          return;
        }

        this.selectCarouselUser(
          tile.dataset.key,
          tile.dataset.name,
          tile.dataset.avatar,
        );
      });
    });
  }
  async selectCarouselUser(key, name, avatar) {
    this.selectedUser = { key, name, avatar };

    os.storage.set(StorageKeys.userId, key);
    os.storage.set(StorageKeys.username, name);
    os.storage.set(StorageKeys.profilePicture, avatar);

    const existingIndex = this.userHistory.findIndex(
      (u) => u.key === key || u.userId === key,
    );
    if (existingIndex >= 0) {
      this.userHistory[existingIndex].avatar = avatar;
      this.userHistory[existingIndex].name = name;
      this.userHistory[existingIndex].userId = key;
    } else {
      this.userHistory.unshift({
        userId: key,
        key,
        name,
        avatar,
        lastLogin: Date.now(),
      });
    }
    this.saveUserHistory();

    const carousel = this.container.querySelector("#user-carousel-row");
    if (carousel) {
      carousel.innerHTML = await this.renderUserCarousel();
      this.bindCarouselTileEvents();

      const selectedTile = carousel.querySelector(
        ".user-carousel-tile.selected",
      );
      if (selectedTile) {
        selectedTile.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }

      const newEditBtn = carousel.querySelector("#avatar-edit-btn");
      if (newEditBtn) {
        const avatarModal = this.container.querySelector("#avatar-edit-modal");
        newEditBtn.addEventListener("click", () => {
          avatarModal.style.display = "flex";
        });
      }
    }

    const actionBtn = this.container?.querySelector("#action-button");
    if (actionBtn) {
      actionBtn.classList.add("transitioning-out");
      await new Promise((r) => setTimeout(r, 100));
      this.updateActionButtonText();
      actionBtn.classList.remove("transitioning-out");
      actionBtn.classList.add("transitioning-in");
      await new Promise((r) => setTimeout(r, 150));
      actionBtn.classList.remove("transitioning-in");
    } else {
      this.updateActionButtonText();
    }
  }

  async handleKeyboardNav(e, handleAction) {
    if (KeybindManager.matches(e, "session.confirm")) {
      e.preventDefault();
      handleAction();
    } else if (KeybindManager.matches(e, "session.cancel")) {
      const avatarModal = this.container.querySelector("#avatar-edit-modal");
      if (avatarModal && avatarModal.style.display !== "none") {
        avatarModal.style.display = "none";
      } else {
        this.hideExtraElements();
      }
    } else if (
      KeybindManager.matches(e, "session.navigateLeft") ||
      KeybindManager.matches(e, "session.navigateRight")
    ) {
      const users =
        this.userHistory.length > 0 ? this.userHistory : [this.selectedUser];
      if (users.length < 2) return;

      const currentIndex = users.findIndex(
        (u) => u.key === this.selectedUser?.key,
      );
      const direction = KeybindManager.matches(e, "session.navigateRight")
        ? 1
        : -1;
      const nextIndex =
        (currentIndex + direction + users.length) % users.length;
      const next = users[nextIndex];

      await this.selectCarouselUser(next.key, next.name, next.avatar);
    }
  }

  async initializeSession() {
    const { name, key, avatar } = this.currentSession;

    os.storage.set(StorageKeys.userId, key);
    os.storage.set(StorageKeys.username, name);
    os.storage.set(StorageKeys.lastLaunchTime, Date.now().toString());
    if (!os.storage.get(StorageKeys.firstLaunchTime)) {
      const lastLaunch = os.storage.get(StorageKeys.lastLaunchTime);
      os.storage.set(
        StorageKeys.firstLaunchTime,
        lastLaunch || Date.now().toString(),
      );
    }
    this.addToUserHistory(this.currentSession);

    if (this.selectedSession !== "Yuki 3D Desktop") {
      await os.fs.setSession(name);
    }

    os.events.emit(BusEvents.SESSION_INITIALIZED, this.currentSession);
    liveActivityManager.init();

    if (this.selectedSession === "Yuki Mac Desktop") {
      applyMacSettings();
    } else {
      disableMacSettings();
    }

    if (
      this.selectedSession === "Yuki Tiling VM" ||
      this.selectedSession === "tiling"
    ) {
      applyTilingSettings();
    } else {
      disableTilingSettings();
    }

    if (this.selectedSession === "Yuki Chrome OS") {
      applyChromeOsSettings();
    } else {
      disableChromeOsSettings();
    }

    if (this.selectedSession === "Yuki Deck Mode") {
      applySteamDeckSettings();
    } else {
      disableSteamDeckSettings();
    }

    if (this.selectedSession === "Yuki Windows 11") {
      applyWin11Settings({ playStartup: true });
    } else {
      disableWin11Settings();
    }

    if (this.selectedSession === "Yuki 3D Desktop") {
      await this.apply3DSettings();
    } else {
      this.disable3DSettings();
    }

    os.window.setFileSystemManager(os.fileSystemManager);
    setTimeout(() => os.window.restoreSession(), 500);

    if (
      !this.skipSetup &&
      !os.storage.get(StorageKeys.setupCompleted) &&
      this.selectedSession === "Yuki Desktop(Default)"
    ) {
      const setupApp = this.os.app.getInstance(ServiceKeys.SETUP);
      if (setupApp) setTimeout(() => setupApp.open(), 1000);
    }

    this.launchStartupApps();

    this.startIdleDetection();
  }

  async apply3DSettings() {
    modeManager.enter(MODES["3D"]);
    const app = this.os.app.getInstance(ServiceKeys.ROOM3D);
    if (app) {
      try {
        await app.launchSystemMode(() => {
          this.disable3DSettings();
        });
      } catch (e) {
        console.error("3D room launch failed:", e);
        this.disable3DSettings();
      }
    }
  }

  disable3DSettings() {
    modeManager.exit(MODES["3D"]);
    const app = this.os.app.getInstance(ServiceKeys.ROOM3D);
    if (app) {
      app.exitSystemMode();
    }
  }

  launchStartupApps() {
    try {
      const startupApps = os.storage.get(StorageKeys.startupApps);
      if (
        !startupApps ||
        !Array.isArray(startupApps) ||
        startupApps.length === 0
      )
        return;
      const delay = 800;
      startupApps.forEach((appId, i) => {
        setTimeout(
          () => {
            os.app.launch(appId).catch(() => {});
          },
          (i + 1) * delay,
        );
      });
    } catch {}
  }

  destroyScreensaver() {
    if (this.screensaverHandle) {
      this.screensaverHandle.destroy();
      this.screensaverHandle = null;
    }
    stopDesktopScreensaverPreview();
  }

  lockToLoginScreen() {
    if (this.isLocked) return;
    this.isLocked = true;
    this.destroyScreensaver();

    if (this.onlineUsersInterval) {
      clearInterval(this.onlineUsersInterval);
      this.onlineUsersInterval = null;
    }

    playSfx(SystemSfx.LOGOFF);

    os.window.closeAll();

    const startMenu = $("#start-menu");
    if (startMenu) {
      startMenu.style.display = "none";
      startMenu.classList.remove("closing");
    }

    return new Promise(async (resolve) => {
      await this.createSessionUI("login", (session) => {
        this.isLocked = false;
        resolve(session);
      });
    });
  }

  async lockSession() {
    if (!this.currentSession || this.isLocked) return;
    this.isLocked = true;
    this.stopIdleDetection();
    this.destroyScreensaver();

    this.lastActiveWindow = $(".window.active") || null;

    const screensaverId = getScreensaverId();
    if (!this.screensaverHandle) {
      this.screensaverHandle = showLockScreensaver(screensaverId, () => {
        this.screensaverHandle = null;
        this.createSessionUI("locked", null);
      });
      os.events.emit(BusEvents.SYSTEM_LOCKED, {});
      return;
    }

    await this.createSessionUI("locked", null);

    os.events.emit(BusEvents.SYSTEM_LOCKED, {});
  }

  unlockSession() {
    if (!this.isLocked) return;
    this.isLocked = false;
    this.destroyScreensaver();
    this.stopLoginTips();

    if (this.container) {
      this.container.classList.add("exit");
      unmountWin11SessionUI(this.container);
      setTimeout(() => {
        this.container.remove();
        this.container = null;
        this.enableContextMenu();
        if (this.keyboardHandler) {
          document.removeEventListener("keydown", this.keyboardHandler);
          this.keyboardHandler = null;
        }
      }, 500);
    } else {
      unmountWin11SessionUI(this.container);
    }

    if (this.timeWorkerUnsub) {
      this.timeWorkerUnsub();
      this.timeWorkerUnsub = null;
    }

    if (this.uptimeInterval) {
      clearInterval(this.uptimeInterval);
      this.uptimeInterval = null;
    }

    if (this.onlineUsersInterval) {
      clearInterval(this.onlineUsersInterval);
      this.onlineUsersInterval = null;
    }

    if (this.lastActiveWindow) {
      os.window.bringToFront(this.lastActiveWindow);
    }
    this.lastActiveWindow = null;

    this.startIdleDetection();

    os.events.emit(BusEvents.SYSTEM_UNLOCKED, {});
  }

  enterSleepMode() {
    if (!this.container || this.container.classList.contains("sleep")) return;

    this.container.classList.add("sleep");

    const sleepOverlay = createElement("div");
    sleepOverlay.className = "sleep-overlay";
    sleepOverlay.id = "sleep-overlay";
    this.container.appendChild(sleepOverlay);

    const wakeLayer = createElement("div");
    wakeLayer.className = "sleep-wake-layer";
    wakeLayer.id = "sleep-wake-layer";
    this.container.appendChild(wakeLayer);

    const wallpaper = this.container.querySelector(".session-wallpaper");
    if (wallpaper && wallpaper.tagName === "VIDEO") {
      wallpaper.pause();
    }

    if (this.timeWorkerUnsub) {
      this.timeWorkerUnsub();
      this.timeWorkerUnsub = null;
    }

    const wakeHandler = () => {
      this.exitSleepMode();
      wakeLayer.removeEventListener("mousemove", wakeHandler);
      wakeLayer.removeEventListener("mousedown", wakeHandler);
      wakeLayer.removeEventListener("keydown", wakeHandler);
    };

    wakeLayer.addEventListener("mousemove", wakeHandler);
    wakeLayer.addEventListener("mousedown", wakeHandler);
    wakeLayer.addEventListener("keydown", wakeHandler);
  }

  exitSleepMode() {
    if (!this.container) return;

    this.container.classList.remove("sleep");

    const sleepOverlay = this.container.querySelector("#sleep-overlay");
    if (sleepOverlay) {
      sleepOverlay.remove();
    }

    const wakeLayer = this.container.querySelector("#sleep-wake-layer");
    if (wakeLayer) {
      wakeLayer.remove();
    }

    const wallpaper = this.container.querySelector(".session-wallpaper");
    if (wallpaper && wallpaper.tagName === "VIDEO") {
      wallpaper.play();
    }

    this.startClock();
  }

  setupDragVisibility() {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    const dragThreshold = 10;

    const handleMouseDown = (e) => {
      isDragging = false;
      startX = e.clientX;
      startY = e.clientY;
    };

    const handleMouseMove = (e) => {
      if (!isDragging) {
        const deltaX = Math.abs(e.clientX - startX);
        const deltaY = Math.abs(e.clientY - startY);
        if (deltaX > dragThreshold || deltaY > dragThreshold) {
          isDragging = true;
          this.showExtraElements();
        }
      }
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    this.container.addEventListener("mousedown", handleMouseDown);
    this.container.addEventListener("mousemove", handleMouseMove);
    this.container.addEventListener("mouseup", handleMouseUp);
    this.container.addEventListener("mouseleave", handleMouseUp);
  }

  startIdleDetection() {
    if (this.idleTimer) return;
    this.resetIdleTimer();
    document.addEventListener("mousemove", this.boundResetIdle, {
      passive: true,
    });
    document.addEventListener("mousedown", this.boundResetIdle, {
      passive: true,
    });
    document.addEventListener("keydown", this.boundResetIdle, {
      passive: true,
    });
    document.addEventListener("touchstart", this.boundResetIdle, {
      passive: true,
    });
    document.addEventListener("scroll", this.boundResetIdle, { passive: true });
  }

  stopIdleDetection() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    document.removeEventListener("mousemove", this.boundResetIdle);
    document.removeEventListener("mousedown", this.boundResetIdle);
    document.removeEventListener("keydown", this.boundResetIdle);
    document.removeEventListener("touchstart", this.boundResetIdle);
    document.removeEventListener("scroll", this.boundResetIdle);
  }

  handleActivity() {
    if (!this.currentSession) return;
    this.resetIdleTimer();
  }

  resetIdleTimer() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    const waitMs = getScreensaverWaitMs();
    if (!waitMs) return;
    this.idleTimer = setTimeout(() => {
      this.lockSession();
    }, waitMs);
  }

  showExtraElements() {
    const content = this.container.querySelector(".session-content");
    if (content && content.classList.contains("extra-hidden")) {
      content.classList.remove("extra-hidden");
      content.classList.add("extra-visible");
    }
  }

  hideExtraElements() {
    const content = this.container.querySelector(".session-content");
    if (content && content.classList.contains("extra-visible")) {
      content.classList.remove("extra-visible");
      content.classList.add("extra-hidden");
    }
  }
}
