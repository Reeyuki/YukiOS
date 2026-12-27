import { SteamDataManager } from "./games.js";
import { SteamSettings } from "./steamSettings.js";

function getLibraryStamp() {
  const stats = SteamDataManager.getStats();
  const latestPlayed = Object.values(stats).reduce(
    (latest, stat) => Math.max(latest, stat?.lastPlayed || 0),
    0,
  );
  return JSON.stringify([
    SteamDataManager.getHidden(),
    SteamDataManager.getFavorites(),
    SteamDataManager.getCollections(),
    SteamSettings.load(),
    latestPlayed,
  ]);
}

export function getSearchQuery(gameRenderer) {
  return (gameRenderer.searchQuery || "").trim().toLowerCase();
}

export function setSectionExpanded(title, expanded) {
  if (SteamDataManager.getCollapsed().includes(title) !== expanded) {
    SteamDataManager.toggleCollapsed(title);
  }
}

export function applyCardFilter(cards, query) {
  cards.forEach((card) => {
    const title =
      card.querySelector(".steam-game-title")?.textContent?.toLowerCase() || "";
    card.style.display = !query || title.includes(query) ? "" : "none";
  });
}

export function markLibraryRendered(host) {
  host.dataset.stamp = getLibraryStamp();
}

export function needsLibraryRender(container, hadOverview) {
  const host = container.querySelector("#steam-sections-host");
  return hadOverview || !host || host.dataset.stamp !== getLibraryStamp();
}

export function applyLibrarySearch(container, gameRenderer) {
  const query = getSearchQuery(gameRenderer);
  const host = container.querySelector("#steam-sections-host");
  if (!host) return;
  let hasMatches = false;
  for (const { title, games } of gameRenderer.currentSections) {
    const wrapper = host.querySelector(
      `[data-section-wrapper="${CSS.escape(title)}"]`,
    );
    if (!wrapper) continue;
    const grid = wrapper.querySelector(".steam-game-grid");
    const header = wrapper.querySelector(".steam-section-header");
    const icon = header?.querySelector("i");
    const matches =
      !query ||
      games.some((game) => (game.title || "").toLowerCase().includes(query));
    wrapper.style.display = matches ? "" : "none";
    if (query) {
      if (!matches) continue;
      hasMatches = true;
      grid.style.display = "grid";
      if (icon) icon.className = "fas fa-chevron-down";
      if (!grid.dataset.filled) gameRenderer.fillGridLazy(grid, games);
      applyCardFilter(grid.querySelectorAll(".steam-game-card"), query);
    } else {
      const expanded =
        SteamDataManager.getCollapsed().includes(title) ||
        gameRenderer.shouldAutoExpandSection(title, games);
      grid.style.display = expanded ? "grid" : "none";
      if (icon)
        icon.className = expanded
          ? "fas fa-chevron-down"
          : "fas fa-chevron-right";
      if (expanded && !grid.dataset.filled)
        gameRenderer.fillGridLazy(grid, games);
      applyCardFilter(grid.querySelectorAll(".steam-game-card"), "");
    }
  }
  const archive = container.querySelector("#archive-section-placeholder");
  if (archive?.archiveGames) {
    const grid = archive.querySelector(".steam-archive-grid");
    const header = archive.querySelector(".steam-section-header");
    const icon = header?.querySelector("i");
    const title = "All Games (Archive)";
    const matches =
      !query ||
      archive.archiveGames.some((game) =>
        (game.title || "").toLowerCase().includes(query),
      );
    archive.style.display = matches ? "" : "none";
    if (query) {
      if (matches) {
        hasMatches = true;
        grid.style.display = "grid";
        if (icon) icon.className = "fas fa-chevron-down";
        archive.fillArchiveGrid();
        applyCardFilter(grid.querySelectorAll(".steam-game-card"), query);
      }
    } else {
      const expanded =
        SteamDataManager.getCollapsed().includes(title) ||
        Boolean(gameRenderer.activeTag && archive.archiveGames.length);
      grid.style.display = expanded ? "grid" : "none";
      if (icon)
        icon.className = expanded
          ? "fas fa-chevron-down"
          : "fas fa-chevron-right";
      if (expanded) archive.fillArchiveGrid();
      applyCardFilter(grid.querySelectorAll(".steam-game-card"), "");
    }
  }
  const luminsdk = container.querySelector("#luminsdk-section-placeholder");
  const whatsNew = container.querySelector(".steam-whats-new");
  if (luminsdk) luminsdk.style.display = query ? "none" : "";
  if (whatsNew) whatsNew.style.display = query ? "none" : "";
  const empty = container.querySelector(".steam-tag-empty");
  if (empty) {
    if (query) {
      empty.textContent = "No games match your search";
      empty.style.display = hasMatches ? "none" : "";
    } else {
      empty.textContent = "No games match this filter";
      empty.style.display = gameRenderer.currentSections.length ? "none" : "";
    }
  }
}
