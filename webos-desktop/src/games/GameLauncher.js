import {
  sendLaunchAnalytics,
  getAnalyticsBase,
  fetchGamePlayCounts,
  getCachedPlayCounts,
} from "../analytics.js";
import { gameMatchesTag } from "./gameTags.js";
import { CDN_CONFIG } from "../shared/cdnConfig.js";
import { lazyImg, observeLazyImages, launcher, steamAudio } from "./games.js";
import { SteamSettings } from "./steamSettings.js";
import { os } from "../framework.js";
import { $, $$, createElement, setText } from "../shared/domUtils.js";
import {
  applyLibrarySearch,
  getSearchQuery,
  setSectionExpanded,
} from "./librarySearch.js";
import { renderOnScroll } from "./renderOnScroll.js";
import { renderSidebar } from "./librarySidebar.js";

const ARCHIVE_BATCH = 40;

let luminFsSyncBound = false;

const toggleLuminFullscreen = (container) => {
  if (!container) return;
  try {
    if (
      document.fullscreenElement === container ||
      document.webkitFullscreenElement === container
    ) {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else if (container.requestFullscreen) {
      container.requestFullscreen();
    } else if (container.webkitRequestFullscreen) {
      container.webkitRequestFullscreen();
    }
  } catch {}
};

const syncLuminFullscreenState = () => {
  const btn = $(".steam-luminsdk-fullscreen-btn");
  if (!btn) return;
  const content = btn.closest(".steam-luminsdk-container");
  const active =
    !!content &&
    (document.fullscreenElement === content ||
      document.webkitFullscreenElement === content);
  const icon = $(".steam-luminsdk-fullscreen-icon", btn);
  const label = $(".steam-luminsdk-fullscreen-label", btn);
  if (icon)
    icon.className = active
      ? "fas fa-compress steam-luminsdk-fullscreen-icon"
      : "fas fa-expand steam-luminsdk-fullscreen-icon";
  if (label) setText(label, active ? "Exit Fullscreen" : "Fullscreen");
};

const bindLuminFullscreenSync = () => {
  if (luminFsSyncBound) return;
  luminFsSyncBound = true;
  document.addEventListener("fullscreenchange", syncLuminFullscreenState);
  document.addEventListener("webkitfullscreenchange", syncLuminFullscreenState);
};

export class GameLauncher {
  constructor(renderer) {
    this.renderer = renderer;
    this.playCounts = getCachedPlayCounts();
  }

  loadPlayCounts() {
    fetchGamePlayCounts().then((counts) => {
      this.playCounts = counts;
      this.updateAllBadges();
    });
  }

  updateAllBadges() {
    $$(".steam-play-count-badge").forEach((badge) => {
      const card = badge.closest(".steam-game-card");
      if (card) {
        const appId = card.dataset.app.toLowerCase().trim();
        badge.textContent = this.playCounts[appId] || 0;
      }
    });
  }

  setCurrentGame(appId) {
    this.renderer.currentGame = appId;
    this.renderer.currentArchiveGame = null;
  }

  closeGame() {}

  async showGameOverlay(title, url) {
    const gameId = url
      .split("?")[0]
      .replace(/\/index\.html$/, "")
      .replace(/\.html$/, "")
      .split("/")
      .filter(Boolean)
      .pop()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
    const analyticsBase = getAnalyticsBase(gameId);
    sendLaunchAnalytics(gameId);

    if (launcher) {
      launcher.openIframeApp({
        appId: gameId,
        type: "game",
        source: url,
        originalName: title,
        analyticsBase,
        isArchive: true,
      });
    } else {
      console.error("No launcher available to open game.");
    }
  }

  async fetchFirstJson(urls) {
    let lastErr = null;
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("Failed to load JSON");
  }

  formatArchiveName(name, url) {
    if (name && name !== "Yuki Game") return name;
    const n = url
      .split("/")
      .pop()
      .replace(/\.html$/, "");
    return n.charAt(0).toUpperCase() + n.slice(1);
  }

  archiveGameId(url) {
    return url
      .split("?")[0]
      .replace(/\/index\.html$/, "")
      .replace(/\.html$/, "")
      .split("/")
      .filter(Boolean)
      .pop()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  }

  getArchiveBase() {
    return `${CDN_CONFIG.repos.games.archiveBase}/archive/`;
  }

  createArchiveCard({ appId, title, url: fullUrl, thumb }) {
    const normalizedApp = appId.toLowerCase().trim();
    const playCount = this.playCounts[normalizedApp] || 0;
    const holder = createElement("div");
    holder.innerHTML = `
          <div class="steam-game-card steam-archive-card" data-app="${appId}" data-url="${fullUrl}" title="${title}">
            <div class="steam-game-img-wrap">
              ${
                thumb
                  ? lazyImg(
                      thumb,
                      `alt="${title}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<div style=\\'width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:var(--bg-secondary);color:var(--text-secondary);\\'><i class=\\'fas fa-gamepad\\' style=\\'font-size:40px;\\'></i></div>'"`,
                    )
                  : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:var(--bg-secondary);color:var(--text-secondary);"><i class="fas fa-gamepad" style="font-size:40px;"></i></div>`
              }
              <div class="steam-play-count-badge">${playCount}</div>
            </div>
            <div class="steam-game-title">${title}</div>
          </div>`.trim();
    return holder.firstElementChild;
  }

  async loadArchiveSection(container, onLaunch, collapsed) {
    this.loadPlayCounts();

    const target = container.querySelector(".steam-library-page");
    if (!target) return;

    const settings = SteamSettings.load();
    if (settings.hideArchiveGames) return;

    const sectionTitle = "All Games (Archive)";
    const sectionId = `steam-section-${sectionTitle.toLowerCase().replace(/\s+/g, "-")}`;
    const isExpanded = collapsed.includes(sectionTitle);
    const base = this.getArchiveBase();

    const yukiosContent = target.querySelector(".steam-yukios-content");
    if (!yukiosContent) return;

    const placeholder = createElement("div");
    placeholder.id = "archive-section-placeholder";
    placeholder.style.minHeight = "36px";
    placeholder.innerHTML = `
      <div class="steam-section-header" id="${sectionId}" data-title="${sectionTitle}" style="cursor: pointer; display: flex; align-items: center; gap: 10px;">
        <i class="fas fa-spinner fa-spin" style="font-size: 10px; color: var(--text-secondary);"></i>
        <div class="steam-section-title">${sectionTitle}</div>
        <div style="height: 1px; flex: 1; background: var(--glass); margin-left: 10px;"></div>
        <span style="font-size: 11px; color: var(--text-secondary); margin-left: 8px;">Loading...</span>
      </div>
    `;
    yukiosContent.appendChild(placeholder);

    try {
      const data = await this.fetchFirstJson([`${base}games.json`]);
      const allGames = Array.isArray(data) ? data : data?.games || [];

      this.renderer.archiveGamesCache = allGames.map((game) => {
        const name = this.formatArchiveName(game.name, game.url);
        const fullUrl = game.url.startsWith("http")
          ? game.url
          : base + game.url;
        const appId = this.archiveGameId(fullUrl);
        let thumb = game.thumbnail
          ? game.thumbnail.startsWith("http")
            ? game.thumbnail
            : base.replace(/\/$/, "") + "/" + game.thumbnail.replace(/^\//, "")
          : "";
        return { appId, title: name, url: fullUrl, thumb };
      });

      const countEl = target.querySelector(".steam-grid-total-count");
      if (countEl) {
        const mainCount = this.renderer.getGames().length;
        countEl.textContent = `${(mainCount + this.renderer.archiveGamesCache.length).toLocaleString()} games`;
      }

      const activeTag = this.renderer.activeTag || "";
      const renderGames = activeTag
        ? this.renderer.archiveGamesCache.filter((g) =>
            gameMatchesTag(g, activeTag),
          )
        : this.renderer.archiveGamesCache;

      const archiveExpanded =
        isExpanded || (renderGames.length > 0 && Boolean(activeTag));

      renderSidebar(this.renderer.gameUI, container, onLaunch);

      placeholder.archiveGames = renderGames;
      placeholder.fillArchiveGrid = () => {
        const query = getSearchQuery(this.renderer.gameRenderer);
        const matches = query
          ? renderGames.filter((g) => g.title.toLowerCase().includes(query))
          : renderGames;
        renderOnScroll(
          gridEl,
          query,
          matches,
          (game) => this.createArchiveCard(game),
          {
            batch: ARCHIVE_BATCH,
            root: gridEl.closest(".steam-main-content"),
            onAppend: observeLazyImages,
          },
        );
      };

      placeholder.innerHTML = `
        <div class="steam-section-header" id="${sectionId}" data-title="${sectionTitle}" style="cursor: pointer; display: flex; align-items: center; gap: 10px;">
          <i class="fas ${archiveExpanded ? "fa-chevron-down" : "fa-chevron-right"}" style="font-size: 10px; color: var(--text-secondary);"></i>
          <div class="steam-section-title">${sectionTitle}</div>
          <div style="height: 1px; flex: 1; background: var(--glass); margin-left: 10px;"></div>
          <span style="font-size: 11px; color: var(--text-secondary); margin-left: 8px;">${renderGames.length} games</span>
        </div>
        <div class="steam-game-grid steam-archive-grid" style="display: ${archiveExpanded ? "grid" : "none"}"></div>
      `;

      const gridEl = placeholder.querySelector(".steam-archive-grid");
      if (archiveExpanded && gridEl) placeholder.fillArchiveGrid();

      placeholder.querySelector(".steam-section-header").onclick = () => {
        const expanded = gridEl.style.display === "none";
        setSectionExpanded(sectionTitle, expanded);
        gridEl.style.display = expanded ? "grid" : "none";
        if (expanded) placeholder.fillArchiveGrid();
        const icon = placeholder.querySelector(".steam-section-header i");
        if (icon) {
          icon.className = `fas ${expanded ? "fa-chevron-down" : "fa-chevron-right"}`;
        }
      };
      applyLibrarySearch(container, this.renderer.gameRenderer);
    } catch (err) {
      console.error("Archive load failed:", err);
      placeholder.innerHTML = `<div style="color:var(--text-secondary);font-size:13px;padding:10px 0;">Failed to load archive games.</div>`;
    }
  }

  loadLuminSDKSection(container, collapsed) {
    const target = container.querySelector(".steam-library-page");
    if (!target) return;

    const settings = SteamSettings.load();
    if (settings.hideLuminSDK) return;

    const sectionTitle = "LuminSDK Games";
    const sectionId = `steam-section-${sectionTitle.toLowerCase().replace(/\s+/g, "-")}`;
    const isExpanded = collapsed.includes(sectionTitle);

    const yukiosContent = target.querySelector(".steam-yukios-content");
    if (!yukiosContent) return;

    const placeholder = createElement("div");
    placeholder.id = "luminsdk-section-placeholder";
    placeholder.innerHTML = `
      <div class="steam-section-header" id="${sectionId}" data-title="${sectionTitle}" style="cursor: pointer; display: flex; align-items: center; gap: 10px;">
        <i class="fas ${isExpanded ? "fa-chevron-down" : "fa-chevron-right"}" style="font-size: 10px; color: var(--text-secondary);"></i>
        <div class="steam-section-title">${sectionTitle}</div>
        <div style="height: 1px; flex: 1; background: var(--glass); margin-left: 10px;"></div>
      </div>
      <div class="steam-luminsdk-container" style="display: ${isExpanded ? "block" : "none"}; padding: 20px 0;">
        <div class="steam-luminsdk-toolbar">
          <button class="steam-luminsdk-fullscreen-btn" type="button">
            <i class="fas fa-expand steam-luminsdk-fullscreen-icon"></i>
            <span class="steam-luminsdk-fullscreen-label">Fullscreen</span>
          </button>
        </div>
        <iframe id="luminsdk-iframe" allowfullscreen class="steam-luminsdk-iframe"></iframe>
      </div>
    `;
    yukiosContent.appendChild(placeholder);

    const iframe = placeholder.querySelector("#luminsdk-iframe");
    if (iframe) {
      iframe.onload = () => {
        if (!iframe.contentWindow) return;
        const iframeDoc =
          iframe.contentDocument || iframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { margin: 0; padding: 0; background: var(--bg-secondary); }
              #games { width: 100%; height: 100%; }
            </style>
          </head>
          <body>
            <div id="games"></div>
            <script src="https://gcore.jsdelivr.net/gh/luminsdk/script@latest/lumin.min.js"><\/script>
            <script>
              Lumin.init({
                container: '#games',
                theme: 'dark'
              });
            <\/script>
          </body>
          </html>
        `);
        iframeDoc.close();
      };
    }

    placeholder.querySelector(".steam-section-header").onclick = () => {
      const content = placeholder.querySelector(".steam-luminsdk-container");
      const expanded = content.style.display === "none";
      setSectionExpanded(sectionTitle, expanded);
      const icon = placeholder.querySelector(".steam-section-header i");
      content.style.display = expanded ? "block" : "none";
      if (icon) {
        icon.className = `fas ${expanded ? "fa-chevron-down" : "fa-chevron-right"}`;
        icon.style.cssText = "font-size: 10px; color: var(--text-secondary);";
      }
    };
    applyLibrarySearch(container, this.renderer.gameRenderer);

    const fullscreenBtn = $(".steam-luminsdk-fullscreen-btn", placeholder);
    if (fullscreenBtn) {
      fullscreenBtn.onclick = () =>
        toggleLuminFullscreen($(".steam-luminsdk-container", placeholder));
    }
    bindLuminFullscreenSync();
  }
}
