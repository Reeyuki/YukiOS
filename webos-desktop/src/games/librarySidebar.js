import { SteamDataManager, observeLazyImages } from "./games.js";
import { getSearchQuery } from "./librarySearch.js";
import { renderOnScroll } from "./renderOnScroll.js";

const SIDEBAR_BATCH = 60;

function getSidebarEntries(ui, hidden, query) {
  const mainGames = ui.renderer.getGames();
  const seen = new Set(mainGames.map((game) => game.app));
  const entries = mainGames
    .filter((game) => !hidden.has(game.app))
    .map((game) => ({ game, id: game.app, isArchive: false }));
  for (const game of ui.renderer.archiveGamesCache || []) {
    if (seen.has(game.appId) || hidden.has(game.appId)) continue;
    seen.add(game.appId);
    entries.push({ game, id: game.appId, isArchive: true });
  }
  if (!query) return entries;
  return entries.filter(({ game }) => game.title.toLowerCase().includes(query));
}

export function renderSidebar(ui, container, onLaunch) {
  const list = container.querySelector(".sidebar-game-list");
  if (!list) return;
  const hidden = SteamDataManager.getHidden();
  const query = getSearchQuery(ui.renderer.gameRenderer);
  const entries = getSidebarEntries(ui, new Set(hidden), query);
  const createItem = ({ game, id, isArchive }) => {
    const item = ui.makeSidebarItem(game, container, onLaunch, isArchive);
    if (isArchive) item.classList.add("sidebar-archive-item");
    const activeId =
      ui.renderer.currentGame || ui.renderer.currentArchiveGame?.appId;
    item.classList.toggle("active", id === activeId);
    return item;
  };
  list.revealGame = (appId) => {
    const index = entries.findIndex((entry) => entry.id === appId);
    if (index !== -1) list.renderThrough(index);
  };
  renderOnScroll(
    list,
    JSON.stringify([query, hidden, entries.length]),
    entries,
    createItem,
    {
      batch: SIDEBAR_BATCH,
      root: list,
      onAppend: observeLazyImages,
    },
  );
}
