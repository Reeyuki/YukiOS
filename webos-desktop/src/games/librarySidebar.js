import { SteamDataManager, observeLazyImages } from "./games.js";
import { getSearchQuery } from "./librarySearch.js";
import { createElement } from "../shared/domUtils.js";

function getArchiveIdSet(renderer, mainGames) {
  if (!renderer.libraryMainAppIds) {
    renderer.libraryMainAppIds = new Set(mainGames.map((game) => game.app));
  }
  return renderer.libraryMainAppIds;
}

function getSidebarGames(ui) {
  const hidden = new Set(SteamDataManager.getHidden());
  const mainGames = ui.renderer
    .getGames()
    .filter((game) => !hidden.has(game.app));
  const mainIds = new Set(ui.renderer.getGames().map((game) => game.app));
  const archiveGames = (ui.renderer.archiveGamesCache || []).filter(
    (game) => !hidden.has(game.appId) && !mainIds.has(game.appId),
  );
  return { mainGames, archiveGames };
}

export function renderSidebar(ui, container, onLaunch) {
  const list = container.querySelector(".sidebar-game-list");
  if (!list) return;
  list.renderToken = (list.renderToken || 0) + 1;
  const renderToken = list.renderToken;
  list.innerHTML = "";
  list.shownIds = new Set();
  const { mainGames, archiveGames } = getSidebarGames(ui);
  const query = getSearchQuery(ui.renderer.gameRenderer);
  if (query) {
    [
      ...mainGames.filter((game) => game.title.toLowerCase().includes(query)),
      ...archiveGames.filter((game) =>
        game.title.toLowerCase().includes(query),
      ),
    ]
      .slice(0, 150)
      .forEach((game) => {
        const isArchive = Boolean(game.appId);
        const item = ui.makeSidebarItem(game, container, onLaunch, isArchive);
        if (isArchive) item.classList.add("sidebar-archive-item");
        list.appendChild(item);
        list.shownIds.add(isArchive ? game.appId : game.app);
      });
    observeLazyImages(list);
  } else {
    const entries = [
      ...mainGames.map((game) => ({ game, isArchive: false })),
      ...archiveGames.map((game) => ({ game, isArchive: true })),
    ];
    let index = 0;
    const renderChunk = (deadline) => {
      if (list.renderToken !== renderToken) return;
      let hasBudget = !deadline || index === 0 || deadline.timeRemaining() > 2;
      while (index < entries.length && hasBudget) {
        const end = Math.min(index + 50, entries.length);
        const mainFragment = document.createDocumentFragment();
        const archiveFragment = document.createDocumentFragment();
        for (; index < end; index += 1) {
          const { game, isArchive } = entries[index];
          const id = isArchive ? game.appId : game.app;
          if (list.shownIds.has(id)) continue;
          const item = ui.makeSidebarItem(game, container, onLaunch, isArchive);
          if (isArchive) item.classList.add("sidebar-archive-item");
          (isArchive ? archiveFragment : mainFragment).appendChild(item);
          list.shownIds.add(id);
        }
        list.insertBefore(
          mainFragment,
          list.querySelector(".sidebar-archive-item"),
        );
        list.appendChild(archiveFragment);
        observeLazyImages(list);
        if (!deadline) break;
        hasBudget = deadline.timeRemaining() > 2;
      }
      if (index < entries.length)
        requestIdleCallback(renderChunk, { timeout: 200 });
      else if (list.renderToken === renderToken) {
        if (ui.renderer.currentGame)
          ui.setActiveSidebarItem(container, ui.renderer.currentGame);
        else if (ui.renderer.currentArchiveGame)
          ui.setActiveSidebarItem(
            container,
            ui.renderer.currentArchiveGame.appId,
          );
      }
    };
    renderChunk();
  }
  if (query) {
    if (ui.renderer.currentGame)
      ui.setActiveSidebarItem(container, ui.renderer.currentGame);
    else if (ui.renderer.currentArchiveGame)
      ui.setActiveSidebarItem(container, ui.renderer.currentArchiveGame.appId);
  }
}

export function appendArchiveSidebarItem(
  renderer,
  container,
  archiveGame,
  onLaunch,
) {
  const list = container.querySelector(".sidebar-game-list");
  if (!list || getSearchQuery(renderer.gameRenderer)) return;
  if (SteamDataManager.getHidden().includes(archiveGame.appId)) return;
  list.shownIds ||= new Set();
  const mainIds = getArchiveIdSet(renderer, renderer.getGames());
  if (list.shownIds.has(archiveGame.appId) || mainIds.has(archiveGame.appId))
    return;
  const item = renderer.makeSidebarItem(archiveGame, container, onLaunch, true);
  item.classList.add("sidebar-archive-item");
  list.appendChild(item);
  list.shownIds.add(archiveGame.appId);
  observeLazyImages(item);
}
