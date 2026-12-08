import "../styles/mediaPlayerApp.css";
import {
  $,
  $$,
  BaseApp,
  os,
  bindEvent,
  toggleClass,
  setText,
  setHTML,
  setStyle,
} from "../framework.js";
import { escapeHtml, formatSize } from "../utils/utils.js";
import { mimeFromName } from "../shared/fileKindDetector.js";
import {
  MediaPlayerStore,
  createExternalTrack,
  createFileTrack,
  groupAlbums,
  groupTracks,
  isMediaName,
  joinPath,
  splitFilePath,
} from "./mediaPlayerStore.js";
import { VIEWS, VIEW_LABELS, renderMediaPlayerUI } from "./mediaPlayerUI.js";
import { showAboutDialog } from "../shared/aboutDialog.js";
import { MediaVisualizer } from "./mediaPlayerVisualizer.js";

const APP_ID = "mediaPlayerApp";
const WINDOW_ID = "media-player-window";
const REPEAT_MODES = ["off", "all", "one"];
const EXPLORER_DRAG_TYPE = "application/x-yukios-explorer";
const INTERNAL_DRAG_TYPE = "application/x-wmp-track";
const SEEK_STEP = 5;
const VOLUME_STEP = 0.05;
const MAX_FOLDER_FILES = 500;
const CATEGORY_LABELS = {
  music: "Music",
  videos: "Videos",
  pictures: "Pictures",
  artists: "Artists",
  albums: "Albums",
  genres: "Genres",
};

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const secs = total % 60;
  const mins = Math.floor((total / 60) % 60);
  const hours = Math.floor(total / 3600);
  const paddedSecs = secs < 10 ? `0${secs}` : String(secs);
  if (hours > 0) return `${hours}:${mins < 10 ? "0" : ""}${mins}:${paddedSecs}`;
  return `${mins}:${paddedSecs}`;
}

function formatTotal(tracks) {
  const total = tracks.reduce(
    (sum, track) => sum + (Number(track.duration) || 0),
    0,
  );
  return formatTime(total);
}

function hashString(value) {
  let hash = 0;
  const text = String(value || "");
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function trackIcon(kind) {
  if (kind === "video") return "film";
  if (kind === "image") return "image";
  return "music";
}

function pluralize(count, singular, plural) {
  return count === 1 ? singular : plural;
}

export class MediaPlayerApp extends BaseApp {
  constructor(services) {
    super(services);
    this.store = new MediaPlayerStore();
    const settings = this.store.settings;
    this.win = null;
    this.winId = WINDOW_ID;
    this.el = null;
    this.queue = this.store
      .getQueueIds()
      .map((id) => this.store.getTrack(id))
      .filter(Boolean);
    this.currentIndex = -1;
    this.currentTrack = null;
    this.selectedIds = new Set();
    this.view = VIEWS.includes(settings.view) ? settings.view : "library";
    this.category = settings.category || "music";
    this.currentPlaylistId = settings.playlistId || null;
    this.search = "";
    this.sort = {
      key: settings.sortKey || "title",
      dir: settings.sortDir === -1 ? -1 : 1,
    };
    this.libraryView = settings.libraryView || "details";
    this.history = [];
    this.historyIndex = -1;
    this.objectUrls = new Set();
    this.thumbUrls = new Map();
    this.currentObjectUrl = null;
    this.loadToken = 0;
    this.isSeeking = false;
    this.repeatMode = REPEAT_MODES.includes(settings.repeat)
      ? settings.repeat
      : "all";
    this.shuffle = !!settings.shuffle;
    this.volume =
      typeof settings.volume === "number"
        ? Math.min(1, Math.max(0, settings.volume))
        : 0.8;
    this.muted = !!settings.muted;
    this.lastPath = settings.lastPath || "";
    this.audioContext = null;
    this.analyser = null;
    this.audioSource = null;
    this.visualizer = null;
    this.lastErrorTrackId = null;
    this.statusTimer = null;
    this.keydownHandler = null;
    this.documentClickHandler = null;
    this.fullscreenHandler = null;
    this.contextItems = [];
    this.dragPayload = null;
    this.dropDepth = 0;
  }

  async open(options = {}) {
    if (await this.isSingletonOpen(this.winId)) {
      if (options.filePath && options.fileName) {
        const dir = Array.isArray(options.filePath)
          ? options.filePath.join("/")
          : String(options.filePath);
        await this.importPath(joinPath(dir, options.fileName), { play: true });
      }
      return;
    }

    const win = os.window.create(
      this.winId,
      "Windows Media Player",
      "680px",
      "600px",
      {
        icon: "papirus:apps/applications-multimedia",
        appId: APP_ID,
      },
    );

    this.win = win;
    this.trackWindow(this.winId, win);
    this.selectedIds.clear();
    this.currentIndex = -1;
    win.classList.add("wmp-window");
    win.setAttribute("tabindex", "0");
    win.innerHTML = this.buildUI();
    this.cacheElements();
    this.visualizer = new MediaVisualizer(this.el.canvas);
    this.applySettings();
    this.setupEvents();
    this.renderAll();
    this.history = [
      {
        view: this.view,
        category: this.category,
        playlistId: this.currentPlaylistId,
      },
    ];
    this.historyIndex = 0;
    this.switchView(this.view, { pushHistory: false, silent: true });
    win.focus();

    if (options.filePath && options.fileName) {
      const dir = Array.isArray(options.filePath)
        ? options.filePath.join("/")
        : String(options.filePath);
      await this.importPath(joinPath(dir, options.fileName), { play: true });
    }
  }

  buildUI() {
    return renderMediaPlayerUI(this.store.settings);
  }

  cacheElements() {
    const win = this.win;
    this.el = {
      app: $(".wmp-app", win),
      tabs: $$(".wmp-tab", win),
      viewPanels: $$(".wmp-view", win),
      navPane: $(".wmp-navpane", win),
      playlistList: $(".wmp-playlist-list", win),
      breadcrumb: $(".wmp-breadcrumb-text", win),
      breadcrumbText: $(".wmp-breadcrumb-text", win),
      libraryContent: $(".wmp-library-content", win),
      libraryCrumb: $(".wmp-library-crumb", win),
      searchInput: $(".wmp-search-input", win),
      listPane: $(".wmp-listpane", win),
      listTitle: $(".wmp-listpane-title", win),
      listItems: $(".wmp-listpane-items", win),
      listCount: $(".wmp-list-count", win),
      listTotal: $(".wmp-list-total", win),
      stage: $(".wmp-stage", win),
      media: $(".wmp-media", win),
      stageImage: $(".wmp-stage-image", win),
      stageArt: $(".wmp-stage-art", win),
      artCover: $(".wmp-art-cover", win),
      artTitle: $(".wmp-art-title", win),
      artArtist: $(".wmp-art-artist", win),
      canvas: $(".wmp-visualizer", win),
      elapsed: $(".wmp-elapsed", win),
      remaining: $(".wmp-remaining", win),
      seek: $(".wmp-seek", win),
      volume: $(".wmp-volume", win),
      playButton: $(".wmp-play", win),
      repeatButton: $(".wmp-repeat", win),
      repeatBadge: $(".wmp-repeat-badge", win),
      shuffleButton: $(".wmp-shuffle", win),
      muteButton: $(".wmp-mute", win),
      nowTitle: $(".wmp-now-title", win),
      nowArtist: $(".wmp-now-artist", win),
      statusText: $(".wmp-status-text", win),
      statusRight: $(".wmp-status-right", win),
      contextMenu: $(".wmp-context-menu", win),
      ripList: $(".wmp-rip-list", win),
      burnManage: $(".wmp-burn-manage", win),
      syncManage: $(".wmp-sync-manage", win),
      syncDevice: $(".wmp-sync-device", win),
      playlistToggle: $(".wmp-playlist-toggle", win),
    };
  }

  applySettings() {
    const settings = this.store.settings;
    if (this.category.startsWith("playlist:")) {
      this.currentPlaylistId = this.category.slice("playlist:".length);
    }
    if (
      this.category.startsWith("playlist:") &&
      !this.store.getPlaylist(this.currentPlaylistId)
    ) {
      this.category = "music";
      this.currentPlaylistId = null;
    }
    this.el.media.volume = this.volume;
    this.el.media.muted = this.muted;
    this.el.syncDevice.value =
      settings.syncDevice || this.el.syncDevice.placeholder;
    this.updateRipSegments();
    if (settings.listPaneOpen !== true) {
      this.el.app.classList.add("wmp-list-collapsed");
    }
    toggleClass(
      this.el.playlistToggle,
      "is-active",
      settings.listPaneOpen === true,
    );
    for (const button of $$(".wmp-view-btn", this.win)) {
      toggleClass(
        button,
        "is-active",
        button.dataset.libraryView === this.libraryView,
      );
    }
    this.updateRepeatUI();
    this.updateShuffleUI();
    this.updateVolumeUI();
  }

  setupEvents() {
    this.bindChromeEvents();
    this.bindNavEvents();
    this.bindLibraryEvents();
    this.bindListPaneEvents();
    this.bindPageEvents();
    this.bindTransportEvents();
    this.bindMediaEvents();
    this.bindDropEvents();
    this.bindKeyboard();
    this.bindContextMenu();
    bindEvent(this.win, "remove", () => this.cleanup());
  }

  bindChromeEvents() {
    for (const trigger of $$(".wmp-menu-trigger", this.win)) {
      bindEvent(trigger, "click", (event) => {
        event.stopPropagation();
        this.showMenuBar(trigger, trigger.dataset.menu);
      });
    }
    bindEvent(this.el.navPane, "click", (event) => {
      const toggle = event.target.closest("[data-tree]");
      if (toggle) {
        event.stopPropagation();
        const open = !toggle.classList.contains("is-open");
        toggleClass(toggle, "is-open", open);
        return;
      }
      const playlist = event.target.closest("[data-playlist]");
      if (playlist) {
        this.setCategory(`playlist:${playlist.dataset.playlist}`);
        return;
      }
      const item = event.target.closest("[data-nav]");
      if (item) this.setCategory(item.dataset.nav);
    });
    for (const button of $$(".wmp-subtab", this.win)) {
      bindEvent(button, "click", (event) => {
        event.stopPropagation();
        this.handleSubtabClick(button.dataset.subview);
      });
    }
  }

  handleTabClick(tab) {
    if (tab === "play") {
      this.switchView(
        this.view === "nowPlaying" || this.view === "library"
          ? this.view
          : "library",
      );
      return;
    }
    if (tab === "burn") {
      this.switchView(
        this.view === "burn" || this.view === "rip" ? this.view : "burn",
      );
      return;
    }
    if (tab === "sync") {
      this.switchView("sync");
      return;
    }
  }

  handleSubtabClick(subview) {
    if (subview === "burn" || subview === "rip") {
      this.switchView(subview);
      for (const button of $$(".wmp-subtab", this.win)) {
        toggleClass(button, "is-active", button.dataset.subview === subview);
      }
    }
  }

  handleViewSwitch(view) {
    if (view !== "details" && view !== "tiles") return;
    this.libraryView = view;
    for (const button of $$(".wmp-view-btn", this.win)) {
      toggleClass(button, "is-active", button.dataset.libraryView === view);
    }
    this.saveSettings();
    this.renderLibrary();
  }

  showHelp() {
    os.dialog.alert(
      "Windows Media Player",
      "Play music, videos and pictures, build a library and manage playlists.",
    );
  }

  bindNavEvents() {
    bindEvent(this.el.navPane, "contextmenu", (event) => {
      const playlist = event.target.closest("[data-playlist]");
      if (!playlist) return;
      event.preventDefault();
      const id = playlist.dataset.playlist;
      this.showContextMenu(
        [
          {
            label: "Play playlist",
            icon: "play",
            action: () => this.playPlaylist(id),
          },
          {
            label: "Rename playlist",
            icon: "pen",
            action: () => this.renamePlaylist(id),
          },
          {
            label: "Delete playlist",
            icon: "trash",
            danger: true,
            action: () => this.deletePlaylist(id),
          },
        ],
        event.clientX,
        event.clientY,
      );
    });
  }

  bindLibraryEvents() {
    bindEvent($(".wmp-organize", this.win), "click", (event) => {
      event.stopPropagation();
      this.showOrganizeMenu(event);
    });
    bindEvent($(".wmp-stream", this.win), "click", (event) => {
      event.stopPropagation();
      this.showStreamMenu(event);
    });
    for (const button of $$(
      ".wmp-create-playlist, .wmp-create-playlist-top",
      this.win,
    )) {
      bindEvent(button, "click", () => this.createPlaylist());
    }
    bindEvent(this.el.searchInput, "input", () => {
      this.search = this.el.searchInput.value.trim().toLowerCase();
      this.renderLibrary();
    });
    for (const button of $$(".wmp-view-btn", this.win)) {
      bindEvent(button, "click", (event) => {
        event.stopPropagation();
        this.handleViewSwitch(button.dataset.libraryView);
      });
    }
    bindEvent($(".wmp-help-btn", this.win), "click", (event) => {
      event.stopPropagation();
      this.showHelp();
    });
    const content = this.el.libraryContent;
    bindEvent(content, "click", (event) => this.handleLibraryClick(event));
    bindEvent(content, "dblclick", (event) =>
      this.handleLibraryDoubleClick(event),
    );
    bindEvent(content, "contextmenu", (event) =>
      this.handleLibraryContextMenu(event),
    );
    bindEvent(content, "dragstart", (event) =>
      this.handleLibraryDragStart(event),
    );
    bindEvent(content, "dragover", (event) =>
      this.handleLibraryDragOver(event),
    );
    bindEvent(content, "drop", (event) => this.handleLibraryDrop(event));
    bindEvent(content, "dragend", () => {
      this.dragPayload = null;
    });
    bindEvent(content, "mouseover", (event) => {
      const star = event.target.closest(".wmp-star");
      if (!star) return;
      const rating = star.closest(".wmp-rating");
      if (!rating) return;
      const value = Number(star.dataset.star);
      for (const s of $$(".wmp-star", rating)) {
        toggleClass(s, "is-preview", Number(s.dataset.star) <= value);
      }
    });
    bindEvent(content, "mouseout", (event) => {
      const rating = event.target.closest(".wmp-rating");
      if (!rating) return;
      for (const s of $$(".wmp-star", rating)) {
        toggleClass(s, "is-preview", false);
      }
    });
  }

  bindListPaneEvents() {
    bindEvent(this.el.listItems, "dblclick", (event) => {
      const row = event.target.closest("[data-queue-index]");
      if (row) this.playQueueIndex(Number(row.dataset.queueIndex));
    });
    bindEvent(this.el.listItems, "click", (event) => {
      const remove = event.target.closest("[data-remove-index]");
      if (remove) {
        this.removeQueueIndex(Number(remove.dataset.removeIndex));
        return;
      }
      const listRemove = event.target.closest("[data-list-remove]");
      if (listRemove) {
        this.removeFromManage(
          listRemove.dataset.list,
          listRemove.dataset.listRemove,
        );
      }
    });
    bindEvent(this.el.listItems, "contextmenu", (event) => {
      const row = event.target.closest("[data-queue-index]");
      if (!row) return;
      event.preventDefault();
      const index = Number(row.dataset.queueIndex);
      const track = this.queue[index];
      if (!track) return;
      this.showContextMenu(
        [
          {
            label: "Play",
            icon: "play",
            action: () => this.playQueueIndex(index),
          },
          {
            label: "Remove from list",
            icon: "trash",
            danger: true,
            action: () => this.removeQueueIndex(index),
          },
          {
            label: "Properties",
            icon: "circle-info",
            action: () => this.showProperties(track),
          },
        ],
        event.clientX,
        event.clientY,
      );
    });
    bindEvent(this.el.listItems, "dragstart", (event) =>
      this.handleQueueDragStart(event),
    );
    bindEvent(this.el.listItems, "dragover", (event) => {
      if (!this.dragPayload || this.dragPayload.type !== "queue") return;
      if (!event.target.closest("[data-queue-index]")) return;
      event.preventDefault();
    });
    bindEvent(this.el.listItems, "drop", (event) =>
      this.handleQueueDrop(event),
    );
    bindEvent(this.el.listItems, "dragend", () => {
      this.dragPayload = null;
    });
    bindEvent($(".wmp-list-clear", this.win), "click", () =>
      this.clearCurrentList(),
    );
    bindEvent($(".wmp-list-collapse", this.win), "click", () =>
      this.toggleListPane(),
    );
    bindEvent(this.el.playlistToggle, "click", () => this.toggleListPane());
  }

  bindPageEvents() {
    bindEvent($(".wmp-rip-import", this.win), "click", () =>
      this.importFolderToLibrary(),
    );
    bindEvent($(".wmp-rip-format-group", this.win), "click", (event) => {
      const button = event.target.closest("[data-rip-format]");
      if (!button) return;
      this.store.settings.ripFormat = button.dataset.ripFormat;
      this.updateRipSegments();
      this.saveSettings();
    });
    bindEvent($(".wmp-rip-quality-group", this.win), "click", (event) => {
      const button = event.target.closest("[data-rip-quality]");
      if (!button) return;
      this.store.settings.ripQuality = button.dataset.ripQuality;
      this.updateRipSegments();
      this.saveSettings();
    });
    bindEvent(this.el.syncDevice, "change", () => this.saveSettings());
    bindEvent(this.el.ripList, "dblclick", (event) => {
      const row = event.target.closest("[data-track-id]");
      if (row) this.playTrackById(row.dataset.trackId);
    });
    bindEvent($(".wmp-burn-add", this.win), "click", () =>
      this.addNowPlayingToManage("burn"),
    );
    bindEvent($(".wmp-burn-clear", this.win), "click", () =>
      this.clearManage("burn"),
    );
    bindEvent($(".wmp-sync-add", this.win), "click", () =>
      this.addNowPlayingToManage("sync"),
    );
    bindEvent($(".wmp-sync-clear", this.win), "click", () =>
      this.clearManage("sync"),
    );
    const main = $(".wmp-main", this.win);
    bindEvent(main, "click", (event) => {
      const button = event.target.closest("[data-manage-action]");
      if (!button) return;
      this.handleManageAction(
        button.dataset.list,
        button.dataset.manageAction,
        button.dataset.id,
      );
    });
    bindEvent(main, "dragstart", (event) => this.handleManageDragStart(event));
    bindEvent(main, "dragover", (event) => {
      if (!this.dragPayload || this.dragPayload.type !== "manage") return;
      if (!event.target.closest("[data-manage-id]")) return;
      event.preventDefault();
    });
    bindEvent(main, "drop", (event) => this.handleManageDrop(event));
    bindEvent(main, "dragend", () => {
      this.dragPayload = null;
    });
  }

  bindTransportEvents() {
    bindEvent($(".wmp-play", this.win), "click", () => this.togglePlay());
    bindEvent($(".wmp-prev", this.win), "click", () => this.previous());
    bindEvent($(".wmp-next", this.win), "click", () => this.next());
    bindEvent($(".wmp-stop", this.win), "click", () => this.stop());
    bindEvent(this.el.shuffleButton, "click", () => this.toggleShuffle());
    bindEvent(this.el.repeatButton, "click", () => this.cycleRepeat());
    bindEvent(this.el.muteButton, "click", () => this.toggleMute());
    bindEvent($(".wmp-fullscreen-2", this.win), "click", () =>
      this.toggleFullscreen(),
    );
    bindEvent($(".wmp-stage-fullscreen", this.win), "click", () =>
      this.toggleFullscreen(),
    );
    bindEvent($(".wmp-stage-playlist", this.win), "click", () =>
      this.toggleListPane(),
    );
    bindEvent(this.el.seek, "pointerdown", () => {
      this.isSeeking = true;
    });
    bindEvent(this.el.seek, "input", () => this.handleSeekInput());
    bindEvent(this.el.seek, "change", () => this.commitSeek());
    bindEvent(this.el.seek, "pointerup", () => {
      if (this.isSeeking) this.commitSeek();
    });
    bindEvent(this.el.seek, "pointercancel", () => {
      this.isSeeking = false;
      this.updateProgress();
    });
    bindEvent(this.el.volume, "input", () =>
      this.setVolume(Number(this.el.volume.value) / 100),
    );
    bindEvent(this.el.stage, "click", (event) => {
      if (event.target.closest("button")) return;
      if (this.currentTrack && this.currentTrack.kind === "video") {
        this.togglePlay();
      }
    });
    bindEvent(this.el.stage, "dblclick", () => this.toggleFullscreen());
  }

  bindMediaEvents() {
    const media = this.el.media;
    bindEvent(media, "timeupdate", () => this.updateProgress());
    bindEvent(media, "durationchange", () => this.updateDuration());
    bindEvent(media, "loadedmetadata", () => this.updateDuration());
    bindEvent(media, "play", () => {
      if (this.currentTrack && this.currentTrack.kind === "audio") {
        this.startVisualizer();
      }
      if (this.audioContext && this.audioContext.state === "suspended") {
        this.audioContext.resume();
      }
      this.updatePlayState();
    });
    bindEvent(media, "pause", () => {
      this.stopVisualizer();
      this.updatePlayState();
    });
    bindEvent(media, "ended", () => this.handleEnded());
    bindEvent(media, "volumechange", () => this.updateVolumeUI());
    bindEvent(media, "error", () => this.handleMediaError());
  }

  bindDropEvents() {
    bindEvent(this.win, "dragenter", (event) => {
      if (!this.hasExternalDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      this.dropDepth += 1;
      toggleClass(this.el.app, "wmp-drop-active", true);
    });
    bindEvent(this.win, "dragover", (event) => {
      if (!this.hasExternalDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "copy";
    });
    bindEvent(this.win, "dragleave", (event) => {
      if (!this.hasExternalDrag(event)) return;
      event.stopPropagation();
      this.dropDepth = Math.max(0, this.dropDepth - 1);
      if (this.dropDepth === 0) {
        toggleClass(this.el.app, "wmp-drop-active", false);
      }
    });
    bindEvent(this.win, "drop", (event) => {
      this.handleDrop(event);
    });
  }

  hasExternalDrag(event) {
    const types = [...(event.dataTransfer?.types || [])];
    if (types.includes(INTERNAL_DRAG_TYPE)) return false;
    return (
      types.includes("Files") ||
      types.includes(EXPLORER_DRAG_TYPE) ||
      types.includes("text/plain")
    );
  }

  async handleDrop(event) {
    if (!this.hasExternalDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    this.dropDepth = 0;
    toggleClass(this.el.app, "wmp-drop-active", false);
    const dataTransfer = event.dataTransfer;
    if (!dataTransfer) return;
    if (dataTransfer.files && dataTransfer.files.length) {
      await this.handleDroppedFiles(Array.from(dataTransfer.files));
      return;
    }
    const explorerRaw = dataTransfer.getData(EXPLORER_DRAG_TYPE);
    if (explorerRaw) {
      await this.handleExplorerDrop(explorerRaw);
      return;
    }
    const text = dataTransfer.getData("text/plain");
    if (text) await this.handleDroppedText(text);
  }

  async handleDroppedFiles(files) {
    const tracks = [];
    for (const file of files) {
      if (!isMediaName(file.name)) continue;
      const track = createExternalTrack(file);
      this.store.upsertLibraryTracks([track]);
      tracks.push(track);
    }
    if (!tracks.length) {
      this.setStatus("No playable media in this drop");
      return;
    }
    for (const track of tracks) this.ensureInQueue(track);
    this.renderAll();
    this.switchView("nowPlaying");
    const index = this.queue.findIndex((track) => track.id === tracks[0].id);
    await this.playQueueIndex(index);
  }

  async handleExplorerDrop(raw) {
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }
    const source = Array.isArray(payload.sourcePath)
      ? payload.sourcePath.join("/")
      : String(payload.sourcePath || "");
    const items = Array.isArray(payload.items) ? payload.items : [];
    let firstTrack = null;
    for (const item of items) {
      const isFile = payload.fileTypes
        ? payload.fileTypes[item] !== false
        : true;
      const fullPath = joinPath(source, item);
      if (isFile) {
        const track = await this.importPath(fullPath, { play: false });
        if (track && !firstTrack) firstTrack = track;
      } else {
        const before = this.queue.length;
        await this.importFolder(fullPath, { enqueue: true });
        if (!firstTrack && this.queue.length > before) {
          firstTrack = this.queue[before];
        }
      }
    }
    if (firstTrack) {
      this.switchView("nowPlaying");
      const index = this.queue.findIndex((track) => track.id === firstTrack.id);
      if (index >= 0) await this.playQueueIndex(index);
    }
  }

  async handleDroppedText(text) {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    let firstTrack = null;
    for (const line of lines) {
      const { name } = splitFilePath(line);
      if (!isMediaName(name)) continue;
      const track = await this.importPath(line, { play: false });
      if (track && !firstTrack) firstTrack = track;
    }
    if (firstTrack) {
      this.switchView("nowPlaying");
      const index = this.queue.findIndex((track) => track.id === firstTrack.id);
      if (index >= 0) await this.playQueueIndex(index);
    }
  }

  bindKeyboard() {
    this.keydownHandler = (event) => {
      if (!this.win || !document.contains(this.win)) return;
      if (!this.isWindowActive()) return;
      if ($(".explorer-confirmation-overlay")) return;
      if (isTypingTarget(event.target)) return;

      const key = event.key;
      const lower = key.toLowerCase();
      if (event.ctrlKey && event.shiftKey && lower === "o") {
        event.preventDefault();
        this.openFolder();
        return;
      }
      if (event.ctrlKey && lower === "o") {
        event.preventDefault();
        this.openFiles();
        return;
      }
      if (event.ctrlKey && lower === "f") {
        event.preventDefault();
        this.toggleFullscreen();
        return;
      }
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      if (key === " ") {
        event.preventDefault();
        this.togglePlay();
      } else if (key === "ArrowLeft") {
        event.preventDefault();
        this.seekBy(-SEEK_STEP);
      } else if (key === "ArrowRight") {
        event.preventDefault();
        this.seekBy(SEEK_STEP);
      } else if (key === "ArrowUp") {
        event.preventDefault();
        this.setVolume(this.volume + VOLUME_STEP);
      } else if (key === "ArrowDown") {
        event.preventDefault();
        this.setVolume(this.volume - VOLUME_STEP);
      } else if (lower === "m") {
        this.toggleMute();
      } else if (lower === "s") {
        this.stop();
      } else if (lower === "n") {
        this.next();
      } else if (lower === "p") {
        this.previous();
      } else if (key === "Escape") {
        this.hideContextMenu();
      }
    };
    document.addEventListener("keydown", this.keydownHandler);
  }

  isWindowActive() {
    if (!this.win) return false;
    const windows = $$(".window");
    let max = -1;
    for (const windowEl of windows) {
      if (windowEl.style.display === "none") continue;
      const value = parseInt(windowEl.style.zIndex || "0", 10) || 0;
      if (value > max) max = value;
    }
    return (parseInt(this.win.style.zIndex || "0", 10) || 0) >= max;
  }

  bindContextMenu() {
    bindEvent(this.el.contextMenu, "click", (event) => {
      const button = event.target.closest("[data-menu-index]");
      if (!button) return;
      const item = this.contextItems[Number(button.dataset.menuIndex)];
      this.hideContextMenu();
      if (item && !item.disabled && typeof item.action === "function") {
        item.action();
      }
    });
    this.documentClickHandler = (event) => {
      if (
        this.el &&
        this.el.contextMenu &&
        !this.el.contextMenu.contains(event.target)
      ) {
        this.hideContextMenu();
      }
    };
    document.addEventListener("click", this.documentClickHandler);
    this.fullscreenHandler = () => this.updateFullscreenUI();
    document.addEventListener("fullscreenchange", this.fullscreenHandler);
  }

  updateFullscreenUI() {
    const active = !!document.fullscreenElement;
    toggleClass(this.el.stage, "is-fullscreen", active);
    const icon = active ? "compress" : "expand";
    for (const button of $$(
      ".wmp-fullscreen-2, .wmp-stage-fullscreen",
      this.win,
    )) {
      setHTML(button, `<i class="fas fa-${icon}"></i>`);
    }
  }

  cleanup() {
    this.disposed = true;
    this.saveSettings();
    this.currentTrack = null;
    if (this.el && this.el.media) {
      this.el.media.pause();
      this.el.media.removeAttribute("src");
      this.el.media.load();
    }
    this.stopVisualizer();
    this.visualizer = null;
    this.cleanupObjectUrls();
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
      this.analyser = null;
      this.audioSource = null;
    }
    if (this.keydownHandler) {
      document.removeEventListener("keydown", this.keydownHandler);
    }
    if (this.documentClickHandler) {
      document.removeEventListener("click", this.documentClickHandler);
    }
    if (this.fullscreenHandler) {
      document.removeEventListener("fullscreenchange", this.fullscreenHandler);
    }
    if (this.statusTimer) clearTimeout(this.statusTimer);
    this.keydownHandler = null;
    this.documentClickHandler = null;
    this.fullscreenHandler = null;
    this.el = null;
    this.win = null;
  }

  saveSettings() {
    const listPaneOpen = false;
    this.store.settings = {
      ...this.store.settings,
      view: this.view,
      category: this.category,
      playlistId: this.currentPlaylistId,
      repeat: this.repeatMode,
      shuffle: this.shuffle,
      volume: this.volume,
      muted: this.muted,
      listPaneOpen,
      lastPath: this.lastPath,
      sortKey: this.sort.key,
      sortDir: this.sort.dir,
      libraryView: this.libraryView,
      syncDevice: this.el?.syncDevice?.value || this.store.settings.syncDevice,
    };
    this.store.saveSettings();
  }

  updateRipSegments() {
    if (!this.el) return;
    for (const button of $$("[data-rip-format]", this.win)) {
      toggleClass(
        button,
        "is-active",
        button.dataset.ripFormat === this.store.settings.ripFormat,
      );
    }
    for (const button of $$("[data-rip-quality]", this.win)) {
      toggleClass(
        button,
        "is-active",
        button.dataset.ripQuality === this.store.settings.ripQuality,
      );
    }
  }

  renderAll() {
    if (!this.el) return;
    this.renderNavPane();
    this.renderLibrary();
    this.renderRip();
    this.renderBurn();
    this.renderSync();
    this.renderListPane();
    this.updateTransport();
    this.updateStage();
    this.updateStatusRight();
  }

  renderNavPane() {
    if (!this.el) return;
    const playlists = this.store.playlists
      .map(
        (playlist) => `
          <button class="wmp-nav-item wmp-playlist-item${this.isActiveNav(`playlist:${playlist.id}`) ? " is-active" : ""}" data-playlist="${playlist.id}" title="${escapeHtml(playlist.name)}">
            <i class="fas fa-list"></i>
            <span class="wmp-nav-label">${escapeHtml(playlist.name)}</span>
          </button>
        `,
      )
      .join("");
    setHTML(this.el.playlistList, playlists);
    for (const item of $$(".wmp-nav-item[data-nav]", this.el.navPane)) {
      toggleClass(item, "is-active", this.isActiveNav(item.dataset.nav));
    }
  }

  isActiveNav(nav) {
    if (nav.startsWith("playlist:")) return this.category === nav;
    if (this.category === nav) return true;
    if (nav === "artists" && this.category.startsWith("artist:")) return true;
    if (nav === "albums" && this.category.startsWith("album:")) return true;
    if (nav === "genres" && this.category.startsWith("genre:")) return true;
    return false;
  }

  setCategory(category) {
    if (!category) return;
    if (category === "nowPlaying") {
      this.switchView("nowPlaying");
      return;
    }
    if (category.startsWith("playlist:")) {
      const id = category.slice("playlist:".length);
      if (!this.store.getPlaylist(id)) return;
      this.currentPlaylistId = id;
    } else {
      this.currentPlaylistId = null;
    }
    this.category = category;
    this.selectedIds.clear();
    this.switchView("library");
    this.renderNavPane();
    this.saveSettings();
  }

  switchView(view, options = {}) {
    if (!this.el || !VIEWS.includes(view)) return;
    const pushHistory = options.pushHistory !== false;
    const silent = options.silent === true;
    this.view = view;
    for (const tab of this.el.tabs) {
      const isPlay = tab.dataset.tab === "play";
      const active = isPlay
        ? view === "library" || view === "nowPlaying"
        : tab.dataset.tab === view;
      toggleClass(tab, "is-active", active);
    }
    for (const panel of this.el.viewPanels) {
      toggleClass(panel, "is-active", panel.dataset.viewPanel === view);
    }
    toggleClass(this.el.navPane, "is-hidden", view !== "library");
    this.updateBreadcrumb();
    this.renderListPane();
    if (view === "library") this.renderLibrary();
    if (view === "rip") this.renderRip();
    if (view === "burn") this.renderBurn();
    if (view === "sync") this.renderSync();
    if (view === "nowPlaying") this.updateStage();
    if (!silent) this.saveSettings();
    if (pushHistory) this.pushHistory();
  }

  updateBreadcrumb() {
    if (!this.el) return;
    if (this.el.breadcrumbText)
      setText(this.el.breadcrumbText, this.updateLibraryCrumb());
  }

  pushHistory() {
    const entry = {
      view: this.view,
      category: this.category,
      playlistId: this.currentPlaylistId,
    };
    const current = this.history[this.historyIndex];
    if (
      current &&
      current.view === entry.view &&
      current.category === entry.category
    ) {
      return;
    }
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(entry);
    if (this.history.length > 40) this.history.shift();
    this.historyIndex = this.history.length - 1;
  }

  goBack() {
    if (this.historyIndex <= 0) return;
    this.historyIndex -= 1;
    this.applyHistoryEntry();
  }

  goForward() {
    if (this.historyIndex >= this.history.length - 1) return;
    this.historyIndex += 1;
    this.applyHistoryEntry();
  }

  applyHistoryEntry() {
    const entry = this.history[this.historyIndex];
    if (!entry) return;
    this.category = entry.category;
    this.currentPlaylistId = entry.playlistId;
    this.switchView(entry.view, { pushHistory: false });
    this.renderNavPane();
  }

  renderLibrary() {
    if (!this.el) return;
    const crumb = this.updateLibraryCrumb();
    setText(this.el.libraryCrumb, crumb);
    const tracks = this.getCategoryTracks();
    let prefix = "";
    if (this.category.startsWith("playlist:")) {
      const playlist = this.store.getPlaylist(this.currentPlaylistId);
      if (playlist) {
        prefix = `
          <div class="wmp-playlist-head">
            <div class="wmp-playlist-head-info">
              <i class="fas fa-list"></i>
              <span>${escapeHtml(playlist.name)}</span>
              <small>${playlist.items.length} ${pluralize(playlist.items.length, "item", "items")}</small>
            </div>
            <div class="wmp-playlist-head-actions">
              <button class="wmp-secondary-btn" data-playlist-action="play"><i class="fas fa-play"></i> Play all</button>
              <button class="wmp-secondary-btn" data-playlist-action="rename"><i class="fas fa-pen"></i> Rename</button>
              <button class="wmp-secondary-btn wmp-danger-btn" data-playlist-action="delete"><i class="fas fa-trash"></i> Delete</button>
            </div>
          </div>
        `;
      }
    }

    if (
      ["artists", "albums", "genres"].includes(this.category) &&
      !this.search
    ) {
      const key =
        this.category === "artists"
          ? "artist"
          : this.category === "albums"
            ? "album"
            : "genre";
      const groups = groupTracks(
        this.store.library.filter((track) => track.kind !== "image"),
        key,
      );
      setHTML(
        this.el.libraryContent,
        `${prefix}${this.renderGroupGrid(key, groups)}`,
      );
      return;
    }

    if (this.category === "music") {
      if (this.libraryView === "tiles") {
        setHTML(
          this.el.libraryContent,
          `${prefix}${this.renderTiles(this.sortTracks(tracks))}`,
        );
        return;
      }
      setHTML(
        this.el.libraryContent,
        `${prefix}${this.renderGroupedMusic(this.sortTracks(tracks))}`,
      );
      return;
    }

    if (this.category === "pictures") {
      setHTML(
        this.el.libraryContent,
        `${prefix}${this.renderPictureGrid(this.sortTracks(tracks))}`,
      );
      this.loadPictureThumbs(this.el.libraryContent);
      return;
    }

    setHTML(
      this.el.libraryContent,
      `${prefix}${this.renderTrackTable(this.sortTracks(tracks))}`,
    );
  }

  updateLibraryCrumb() {
    if (this.category.startsWith("playlist:")) {
      const playlist = this.store.getPlaylist(this.currentPlaylistId);
      return `Library > Music > ${playlist ? playlist.name : "Playlist"}`;
    }
    if (this.category.startsWith("artist:")) {
      return `Library > Music > Artists > ${this.category.slice("artist:".length)}`;
    }
    if (this.category.startsWith("album:")) {
      return `Library > Music > Albums > ${this.category.slice("album:".length)}`;
    }
    if (this.category.startsWith("genre:")) {
      return `Library > Music > Genres > ${this.category.slice("genre:".length)}`;
    }
    return "Library > Music > All music";
  }

  getCategoryTracks() {
    let tracks = this.store.library;
    if (this.category === "music") {
      tracks = tracks.filter((track) => track.kind === "audio");
    } else if (this.category === "videos") {
      tracks = tracks.filter((track) => track.kind === "video");
    } else if (this.category === "pictures") {
      tracks = tracks.filter((track) => track.kind === "image");
    } else if (this.category.startsWith("playlist:")) {
      const playlist = this.store.getPlaylist(this.currentPlaylistId);
      tracks = playlist
        ? playlist.items.map((id) => this.store.getTrack(id)).filter(Boolean)
        : [];
    } else if (this.category.startsWith("artist:")) {
      const name = this.category.slice("artist:".length);
      tracks = tracks.filter((track) => (track.artist || "Unknown") === name);
    } else if (this.category.startsWith("album:")) {
      const name = this.category.slice("album:".length);
      tracks = tracks.filter((track) => (track.album || "Unknown") === name);
    } else if (this.category.startsWith("genre:")) {
      const name = this.category.slice("genre:".length);
      tracks = tracks.filter((track) => (track.genre || "Unknown") === name);
    } else if (["artists", "albums", "genres"].includes(this.category)) {
      tracks = tracks.filter((track) => track.kind !== "image");
    } else {
      tracks = [...tracks];
    }
    if (this.search) {
      tracks = tracks.filter((track) =>
        [track.title, track.artist, track.album, track.genre, track.name]
          .join(" ")
          .toLowerCase()
          .includes(this.search),
      );
    }
    return tracks;
  }

  sortTracks(tracks) {
    const key = this.sort.key;
    const dir = this.sort.dir;
    return [...tracks].sort((a, b) => {
      if (key === "trackNumber") {
        const aValue = Number(a.trackNumber) || 0;
        const bValue = Number(b.trackNumber) || 0;
        if (aValue < bValue) return -1 * dir;
        if (aValue > bValue) return 1 * dir;
        return 0;
      }
      if (key === "duration") {
        const aValue = a.duration || 0;
        const bValue = b.duration || 0;
        if (aValue < bValue) return -1 * dir;
        if (aValue > bValue) return 1 * dir;
        return 0;
      }
      const aValue = String(a[key] || "").toLowerCase();
      const bValue = String(b[key] || "").toLowerCase();
      if (aValue < bValue) return -1 * dir;
      if (aValue > bValue) return 1 * dir;
      return 0;
    });
  }

  renderTableHead() {
    const keys = [
      "album",
      "trackNumber",
      "title",
      "duration",
      "rating",
      "contributingArtist",
      "composer",
    ];
    const labels = {
      album: "Album",
      trackNumber: "#",
      title: "Title",
      duration: "Length",
      rating: "Rating",
      contributingArtist: "Contributing artist",
      composer: "Composer",
    };
    return keys.map((key) => this.sortHeader(key, labels[key])).join("");
  }

  sortHeader(key, label) {
    const active = this.sort.key === key;
    const icon = active
      ? this.sort.dir === 1
        ? "caret-up"
        : "caret-down"
      : "sort";
    return `<button class="wmp-col wmp-col-${key}${active ? " is-sorted" : ""}" data-sort="${key}">${label}<i class="fas fa-${icon}"></i></button>`;
  }

  renderTrackCells(track, index) {
    const rating = Number(track.rating) || 0;
    const stars = []
      .concat(Array(5))
      .map((item, n) => {
        const star = n + 1;
        const on = star <= rating;
        return `<button class="wmp-star${on ? " is-on" : ""}" data-star="${star}" data-track-id="${escapeHtml(track.id)}" aria-label="${star} stars"><i class="fas fa-star"></i></button>`;
      })
      .join("");
    return `
      <div class="wmp-cell wmp-cell-album">${escapeHtml(track.album || "")}</div>
      <div class="wmp-cell wmp-cell-trackNumber">${track.trackNumber != null ? track.trackNumber : ""}</div>
      <div class="wmp-cell wmp-cell-title">${escapeHtml(track.title)}</div>
      <div class="wmp-cell wmp-cell-duration">${track.duration ? formatTime(track.duration) : "--:--"}</div>
      <div class="wmp-cell wmp-cell-rating">
        <div class="wmp-rating" data-rating-track="${escapeHtml(track.id)}">${stars}</div>
      </div>
      <div class="wmp-cell wmp-cell-contributingArtist">${escapeHtml(track.contributingArtist || track.artist || "")}</div>
      <div class="wmp-cell wmp-cell-composer">${escapeHtml(track.composer || "")}</div>
    `;
  }

  renderTrackRow(track, index) {
    const selected = this.selectedIds.has(track.id);
    const playing = this.currentTrack && this.currentTrack.id === track.id;
    return `
      <div class="wmp-row${selected ? " is-selected" : ""}${playing ? " is-playing" : ""}" data-track-id="${escapeHtml(track.id)}" data-track-index="${index}" draggable="false">
        ${this.renderTrackCells(track, index)}
      </div>
    `;
  }

  refreshTrackRow(trackId) {
    if (!this.el) return;
    const track = this.store.getTrack(trackId);
    if (!track) return;
    for (const row of $$("[data-track-id]", this.el.libraryContent)) {
      if (row.dataset.trackId !== trackId) continue;
      const index = Number(row.dataset.trackIndex);
      row.innerHTML = this.renderTrackCells(track, index);
      toggleClass(row, "is-selected", this.selectedIds.has(trackId));
      toggleClass(
        row,
        "is-playing",
        this.currentTrack && this.currentTrack.id === trackId,
      );
      return;
    }
  }

  renderTrackTable(tracks) {
    if (!tracks.length) return this.renderEmptyState();
    const rows = tracks
      .map((track, index) => this.renderTrackRow(track, index))
      .join("");
    return `
      <div class="wmp-table">
        <div class="wmp-table-head">${this.renderTableHead()}</div>
        <div class="wmp-table-body">${rows}</div>
      </div>
    `;
  }

  albumInitials(name) {
    const parts = String(name || "")
      .split(/\s+/)
      .filter(Boolean);
    let initials = "";
    for (const part of parts) {
      initials += part.charAt(0);
      if (initials.length >= 2) break;
    }
    return initials || "?";
  }

  renderAlbumBlock(albumName, albumTracks) {
    if (!albumTracks.length) return "";
    const first = albumTracks[0];
    const artist = first.contributingArtist || first.artist || "Unknown Artist";
    const genre = first.genre || "";
    const year = first.year || "";
    const initials = this.albumInitials(albumName);
    const rows = albumTracks
      .map((track, index) => this.renderTrackRow(track, index))
      .join("");
    return `
      <div class="wmp-album-block">
        <div class="wmp-album-art"><span class="wmp-album-placeholder" title="${escapeHtml(albumName)}">${initials}</span></div>
        <div class="wmp-album-meta">
          <span class="wmp-album-title">${escapeHtml(albumName)}</span>
          <span class="wmp-album-artist">${escapeHtml(artist)}</span>
          <span class="wmp-album-genre">${escapeHtml(genre)}</span>
          <span class="wmp-album-year">${escapeHtml(year)}</span>
        </div>
        <div class="wmp-album-tracks">${rows}</div>
      </div>
    `;
  }

  renderGroupedMusic(tracks) {
    if (!tracks.length) return this.renderEmptyState();
    const artistGroups = groupAlbums(tracks) || [];
    const blocks = [];
    for (const artistGroup of artistGroups) {
      const artist = String(artistGroup[0] || "Unknown Artist");
      const albums = Array.isArray(artistGroup[1]) ? artistGroup[1] : [];
      blocks.push(
        `<div class="wmp-group-header" data-group-artist="${escapeHtml(artist)}">${escapeHtml(artist)}</div>`,
      );
      for (const albumGroup of albums) {
        if (Array.isArray(albumGroup) && albumGroup.length === 2) {
          blocks.push(
            this.renderAlbumBlock(
              String(albumGroup[0] || "Unknown Album"),
              albumGroup[1] || [],
            ),
          );
        } else if (Array.isArray(albumGroup)) {
          blocks.push(this.renderAlbumBlock("Unknown Album", albumGroup));
        }
      }
    }
    return `<div class="wmp-grouped-library">${blocks.join("")}</div>`;
  }

  renderTiles(tracks) {
    if (!tracks.length) return this.renderEmptyState();
    const albums = new Map();
    for (const track of tracks) {
      const name = track.album || "Unknown Album";
      if (!albums.has(name)) albums.set(name, []);
      albums.get(name).push(track);
    }
    const tiles = [...albums.entries()]
      .map(([name, albumTracks]) => {
        const first = albumTracks[0];
        const artist =
          first.contributingArtist || first.artist || "Unknown Artist";
        const initials = this.albumInitials(name);
        return `
        <div class="wmp-tile" data-album="${escapeHtml(name)}">
          <div class="wmp-album-art"><span class="wmp-album-placeholder">${initials}</span></div>
          <div class="wmp-tile-title">${escapeHtml(name)}</div>
          <div class="wmp-tile-artist">${escapeHtml(artist)}</div>
          <div class="wmp-tile-count">${albumTracks.length}</div>
        </div>
      `;
      })
      .join("");
    return `<div class="wmp-tiles">${tiles}</div>`;
  }

  renderGroupGrid(kind, groups) {
    if (!groups.length) return this.renderEmptyState();
    const icon =
      kind === "artist" ? "user" : kind === "album" ? "compact-disc" : "tags";
    const cards = groups
      .map(
        ([name, tracks]) => `
          <button class="wmp-group-card" data-group="${kind}" data-group-name="${escapeHtml(name)}">
            <span class="wmp-group-icon"><i class="fas fa-${icon}"></i></span>
            <span class="wmp-group-name">${escapeHtml(name)}</span>
            <span class="wmp-group-count">${tracks.length} ${pluralize(tracks.length, "item", "items")}</span>
          </button>
        `,
      )
      .join("");
    return `<div class="wmp-group-grid">${cards}</div>`;
  }

  renderPictureGrid(tracks) {
    if (!tracks.length) return this.renderEmptyState();
    const cards = tracks
      .slice(0, 120)
      .map(
        (track) => `
          <div class="wmp-picture-card${this.selectedIds.has(track.id) ? " is-selected" : ""}" data-track-id="${escapeHtml(track.id)}" data-picture-id="${escapeHtml(track.id)}">
            <div class="wmp-picture-frame">
              <img class="wmp-picture-thumb" alt="">
              <i class="fas fa-image"></i>
            </div>
            <div class="wmp-picture-name">${escapeHtml(track.title)}</div>
          </div>
        `,
      )
      .join("");
    return `<div class="wmp-picture-grid">${cards}</div>`;
  }

  async loadPictureThumbs(container) {
    const images = $$(".wmp-picture-thumb", container).slice(0, 60);
    for (const image of images) {
      const card = image.closest("[data-picture-id]");
      if (!card) continue;
      const id = card.dataset.pictureId;
      if (this.thumbUrls.has(id)) {
        image.src = this.thumbUrls.get(id);
        continue;
      }
      const track = this.store.getTrack(id);
      if (!track) continue;
      try {
        const blob = await this.getTrackBlob(track);
        if (!blob) continue;
        const url = URL.createObjectURL(blob);
        this.thumbUrls.set(id, url);
        this.objectUrls.add(url);
        image.src = url;
      } catch {
        void 0;
      }
    }
  }

  renderEmptyState() {
    return `
      <div class="wmp-empty">
        <i class="fas fa-compact-disc"></i>
        <p>This view is empty</p>
        <button class="wmp-primary-btn" data-empty-open="true">Open files</button>
      </div>
    `;
  }

  renderRip() {
    if (!this.el) return;
    const recent = [...this.store.library]
      .filter((track) => track.kind !== "image")
      .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
      .slice(0, 8);
    const rows = recent.length
      ? recent
          .map(
            (track) => `
              <div class="wmp-recent-row" data-track-id="${escapeHtml(track.id)}">
                <i class="fas fa-${trackIcon(track.kind)}"></i>
                <span class="wmp-recent-title">${escapeHtml(track.title)}</span>
                <span class="wmp-recent-artist">${escapeHtml(track.artist || "")}</span>
              </div>
            `,
          )
          .join("")
      : `<div class="wmp-empty-inline">No media imported yet</div>`;
    setHTML(this.el.ripList, rows);
  }

  renderBurn() {
    if (!this.el) return;
    this.renderManageList(this.el.burnManage, this.store.getBurnList(), "burn");
  }

  renderSync() {
    if (!this.el) return;
    this.renderManageList(this.el.syncManage, this.store.getSyncList(), "sync");
  }

  renderManageList(container, ids, list) {
    const tracks = ids.map((id) => this.store.getTrack(id)).filter(Boolean);
    const rows = tracks.length
      ? tracks
          .map(
            (track, index) => `
              <div class="wmp-manage-row" data-manage-id="${escapeHtml(track.id)}" data-manage-list="${list}" draggable="true">
                <span class="wmp-manage-index">${index + 1}</span>
                <span class="wmp-manage-title">${escapeHtml(track.title)}</span>
                <span class="wmp-manage-artist">${escapeHtml(track.artist || "")}</span>
                <span class="wmp-manage-time">${track.duration ? formatTime(track.duration) : "--:--"}</span>
                <button class="wmp-icon-btn" data-manage-action="up" data-list="${list}" data-id="${escapeHtml(track.id)}" title="Move up"><i class="fas fa-chevron-up"></i></button>
                <button class="wmp-icon-btn" data-manage-action="down" data-list="${list}" data-id="${escapeHtml(track.id)}" title="Move down"><i class="fas fa-chevron-down"></i></button>
                <button class="wmp-icon-btn" data-manage-action="remove" data-list="${list}" data-id="${escapeHtml(track.id)}" title="Remove"><i class="fas fa-times"></i></button>
              </div>
            `,
          )
          .join("")
      : `<div class="wmp-empty-inline">List is empty</div>`;
    setHTML(container, rows);
  }

  renderListPane() {
    if (!this.el) return;
    const mode =
      this.view === "burn" ? "burn" : this.view === "sync" ? "sync" : "queue";
    const title =
      mode === "burn"
        ? "Burn list"
        : mode === "sync"
          ? "Sync list"
          : "Now Playing";
    setText(this.el.listTitle, title);

    let rows = "";
    let total = 0;
    if (mode === "queue") {
      total = this.queue.length;
      rows = this.queue
        .map(
          (track, index) => `
            <div class="wmp-list-row${index === this.currentIndex ? " is-playing" : ""}" data-queue-index="${index}" draggable="true">
              <span class="wmp-list-index">${index + 1}</span>
              <span class="wmp-list-title">${escapeHtml(track.title)}</span>
              <span class="wmp-list-time">${track.duration ? formatTime(track.duration) : ""}</span>
              <button class="wmp-list-remove" data-remove-index="${index}" title="Remove"><i class="fas fa-times"></i></button>
            </div>
          `,
        )
        .join("");
    } else {
      const ids =
        mode === "burn" ? this.store.getBurnList() : this.store.getSyncList();
      const tracks = ids.map((id) => this.store.getTrack(id)).filter(Boolean);
      total = tracks.length;
      rows = tracks
        .map(
          (track, index) => `
            <div class="wmp-list-row" data-manage-id="${escapeHtml(track.id)}">
              <span class="wmp-list-index">${index + 1}</span>
              <span class="wmp-list-title">${escapeHtml(track.title)}</span>
              <span class="wmp-list-time">${track.duration ? formatTime(track.duration) : ""}</span>
              <button class="wmp-list-remove" data-list-remove="${escapeHtml(track.id)}" data-list="${mode}" title="Remove"><i class="fas fa-times"></i></button>
            </div>
          `,
        )
        .join("");
    }

    if (!rows) {
      rows = `<div class="wmp-empty-inline">List is empty</div>`;
    }
    setHTML(this.el.listItems, rows);
    setText(this.el.listCount, `${total} ${pluralize(total, "item", "items")}`);
    const tracks =
      mode === "queue"
        ? this.queue
        : (mode === "burn"
            ? this.store.getBurnList()
            : this.store.getSyncList()
          )
            .map((id) => this.store.getTrack(id))
            .filter(Boolean);
    setText(this.el.listTotal, formatTotal(tracks));
  }

  updateStatusRight() {
    if (!this.el) return;
    const count = this.store.library.length;
    setText(
      this.el.statusRight,
      `${count} ${pluralize(count, "item", "items")} in library`,
    );
  }

  setStatus(text, timeout = 0) {
    if (!this.el) return;
    setText(this.el.statusText, text);
    if (this.statusTimer) clearTimeout(this.statusTimer);
    if (timeout) {
      this.statusTimer = setTimeout(() => {
        if (this.el) setText(this.el.statusText, "");
      }, timeout);
    }
  }

  updateTransport() {
    if (!this.el) return;
    this.updatePlayState();
    this.updateRepeatUI();
    this.updateShuffleUI();
    this.updateVolumeUI();
    const track = this.currentTrack;
    setText(this.el.nowTitle, track ? track.title : "Nothing playing");
    setText(
      this.el.nowArtist,
      track
        ? track.artist ||
            (track.kind === "video"
              ? "Video"
              : track.kind === "image"
                ? "Picture"
                : "")
        : "",
    );
  }

  updatePlayState() {
    if (!this.el) return;
    const playing = !this.el.media.paused;
    setHTML(
      this.el.playButton,
      `<i class="fas fa-${playing ? "pause" : "play"}"></i>`,
    );
    this.el.playButton.title = playing ? "Pause" : "Play";
  }

  updateRepeatUI() {
    if (!this.el) return;
    toggleClass(this.el.repeatButton, "is-active", this.repeatMode !== "off");
    setText(this.el.repeatBadge, this.repeatMode === "one" ? "1" : "");
    this.syncMediaLoop();
  }

  syncMediaLoop() {
    if (!this.el?.media) return;
    this.el.media.loop =
      this.repeatMode === "one" ||
      (this.repeatMode === "all" && this.queue.length <= 1);
  }

  updateShuffleUI() {
    if (!this.el) return;
    toggleClass(this.el.shuffleButton, "is-active", this.shuffle);
  }

  updateVolumeUI() {
    if (!this.el) return;
    const value = this.muted ? 0 : this.volume;
    this.el.volume.value = Math.round(value * 100);
    this.el.volume.style.setProperty("--p", `${Math.round(value * 100)}%`);
    const icon =
      this.muted || this.volume === 0
        ? "volume-xmark"
        : this.volume < 0.5
          ? "volume-low"
          : "volume-high";
    setHTML(this.el.muteButton, `<i class="fas fa-${icon}"></i>`);
  }

  updateStage() {
    if (!this.el) return;
    const track = this.currentTrack;
    const stage = this.el.stage;
    stage.classList.toggle("has-track", !!track);
    stage.classList.toggle("is-audio", track?.kind === "audio");
    stage.classList.toggle("is-video", track?.kind === "video");
    stage.classList.toggle("is-image", track?.kind === "image");
    const view = $(".wmp-view-now-playing", this.win);
    toggleClass(
      view,
      "is-seek-visible",
      !!(track && (track.kind === "audio" || track.kind === "video")),
    );
  }

  updateArt(track) {
    if (!this.el || !track) return;
    this.el.stageArt.className = `wmp-stage-art wmp-art-tone-${hashString(`${track.title}${track.artist}`) % 6}`;
    setHTML(
      this.el.artCover,
      `<i class="fas fa-${trackIcon(track.kind)}"></i>`,
    );
    setText(this.el.artTitle, track.title);
    setText(
      this.el.artArtist,
      track.artist ||
        (track.kind === "video"
          ? "Video"
          : track.kind === "image"
            ? "Picture"
            : "Unknown artist"),
    );
  }

  updateNowPlayingUI(track) {
    this.updateArt(track);
    this.updateStage();
    this.updateTransport();
    if (track) {
      os.window.setTitle(this.winId, `${track.title} - Windows Media Player`);
    } else {
      os.window.setTitle(this.winId, "Windows Media Player");
    }
  }

  async getTrackBlob(track) {
    if (track.file) return track.file;
    const blob = await os.fs.readBinaryFile(track.dir, track.name);
    if (blob && blob.size > 0) return blob;
    const content = await os.fs.getFileContent(track.dir, track.name);
    if (content instanceof Blob && content.size > 0) return content;
    if (content instanceof ArrayBuffer && content.byteLength > 0) {
      return new Blob([content], { type: mimeFromName(track.name) });
    }
    if (typeof content === "string" && content) {
      if (
        content.startsWith("http://") ||
        content.startsWith("https://") ||
        content.startsWith("/") ||
        content.startsWith("data:") ||
        content.startsWith("blob:")
      ) {
        return content;
      }
      return new Blob([Uint8Array.from(content, (c) => c.charCodeAt(0))], {
        type: mimeFromName(track.name),
      });
    }
    return null;
  }

  releaseObjectUrl(url) {
    if (!url) return;
    URL.revokeObjectURL(url);
    this.objectUrls.delete(url);
  }

  cleanupObjectUrls() {
    for (const url of this.objectUrls) URL.revokeObjectURL(url);
    this.objectUrls.clear();
    this.thumbUrls.clear();
    this.currentObjectUrl = null;
  }

  ensureInQueue(track) {
    const index = this.queue.findIndex((item) => item.id === track.id);
    if (index >= 0) return index;
    this.queue.push(track);
    this.syncQueue();
    return this.queue.length - 1;
  }

  syncQueue() {
    this.store.setQueueIds(
      this.queue.filter((track) => !track.ephemeral).map((track) => track.id),
    );
  }

  async playTrackById(id) {
    const track =
      this.store.getTrack(id) || this.queue.find((item) => item.id === id);
    if (!track) return;
    const index = this.ensureInQueue(track);
    this.switchView("nowPlaying");
    await this.playQueueIndex(index);
  }

  async playQueueIndex(index) {
    const track = this.queue[index];
    if (!track) return;
    this.currentIndex = index;
    this.currentTrack = track;
    await this.loadTrack(track, true);
    this.updateTransport();
    this.renderListPane();
  }

  async loadTrack(track, autoplay) {
    if (!this.el) return;
    this.loadToken += 1;
    const token = this.loadToken;
    this.setStatus(`Opening ${track.name}`);
    try {
      const source = await this.getTrackBlob(track);
      if (token !== this.loadToken) return;
      if (!source) throw this.mediaError(0);
      const url =
        typeof source === "string" ? source : URL.createObjectURL(source);
      const previousUrl = this.currentObjectUrl;
      this.currentObjectUrl = url;
      if (typeof source !== "string") this.objectUrls.add(url);

      if (track.kind === "image") {
        this.el.media.pause();
        this.el.media.removeAttribute("src");
        this.el.media.load();
        this.el.stageImage.src = url;
      } else {
        this.el.stageImage.removeAttribute("src");
        if (/^https?:/i.test(url)) {
          this.el.media.crossOrigin = "anonymous";
        } else {
          this.el.media.removeAttribute("crossorigin");
        }
        this.el.media.src = url;
        this.el.media.load();
        this.el.media.volume = this.volume;
        this.el.media.muted = this.muted;
        this.syncMediaLoop();
        if (track.kind === "audio") {
          this.ensureAudioGraph();
        } else if (
          this.audioContext &&
          this.audioContext.state === "suspended"
        ) {
          this.audioContext.resume();
        }
        if (autoplay) {
          try {
            await this.el.media.play();
          } catch (error) {
            if (error.name === "NotAllowedError") {
              this.setStatus("Press play to start playback");
            } else if (error.name !== "AbortError") {
              throw error;
            }
          }
        }
      }

      if (previousUrl && previousUrl !== url) {
        this.releaseObjectUrl(previousUrl);
      }
      this.lastErrorTrackId = null;
      this.updateNowPlayingUI(track);
      this.setStatus(`Playing ${track.title}`);
    } catch (error) {
      if (token !== this.loadToken) return;
      const code = Number(error && error.code) || 0;
      this.setStatus(
        `Cannot play ${track.name}: ${this.statusReasonFor(code)}`,
      );
      if (this.lastErrorTrackId !== track.id) {
        this.lastErrorTrackId = track.id;
        await os.dialog.alert(
          "Media Player",
          this.errorMessageFor(track, error),
        );
      }
    }
  }

  togglePlay() {
    if (!this.currentTrack) {
      if (this.queue.length) {
        this.playQueueIndex(0);
      } else {
        this.openFiles();
      }
      return;
    }
    if (this.currentTrack.kind === "image") {
      this.setStatus("This item is a picture");
      return;
    }
    if (this.currentTrack.kind === "audio") {
      this.ensureAudioGraph();
    } else if (this.audioContext && this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
    if (this.el.media.paused) {
      this.el.media.play().catch(() => {});
    } else {
      this.el.media.pause();
    }
  }

  stop() {
    if (!this.el) return;
    this.el.media.pause();
    this.el.media.currentTime = 0;
    this.updateProgress();
    this.updatePlayState();
  }

  next() {
    if (!this.queue.length) return;
    let nextIndex;
    if (this.shuffle && this.queue.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * this.queue.length);
      } while (nextIndex === this.currentIndex);
    } else {
      nextIndex = this.currentIndex + 1;
    }
    if (nextIndex >= this.queue.length) {
      if (this.repeatMode === "all") {
        nextIndex = 0;
      } else {
        this.stop();
        return;
      }
    }
    this.playQueueIndex(nextIndex);
  }

  previous() {
    if (!this.queue.length) return;
    if (this.el.media.currentTime > 3) {
      this.el.media.currentTime = 0;
      return;
    }
    let index = this.currentIndex - 1;
    if (index < 0) {
      index = this.repeatMode === "all" ? this.queue.length - 1 : 0;
    }
    this.playQueueIndex(index);
  }

  handleEnded() {
    if (this.repeatMode === "one") {
      this.el.media.currentTime = 0;
      this.el.media.play().catch(() => {});
      return;
    }
    this.next();
  }

  seekBy(seconds) {
    if (!this.el || !Number.isFinite(this.el.media.duration)) return;
    this.el.media.currentTime = Math.min(
      this.el.media.duration,
      Math.max(0, this.el.media.currentTime + seconds),
    );
    this.updateProgress();
  }

  handleSeekInput() {
    if (!this.el) return;
    this.isSeeking = true;
    const pct = Number(this.el.seek.value) / 1000;
    const duration = Number.isFinite(this.el.media.duration)
      ? this.el.media.duration
      : 0;
    setText(this.el.elapsed, formatTime(pct * duration));
    setText(
      this.el.remaining,
      `-${formatTime(Math.max(0, duration - pct * duration))}`,
    );
    this.el.seek.style.setProperty("--p", `${pct * 100}%`);
  }

  commitSeek() {
    if (!this.el) return;
    const duration = this.el.media.duration;
    if (Number.isFinite(duration) && duration > 0) {
      this.el.media.currentTime =
        (Number(this.el.seek.value) / 1000) * duration;
    }
    this.isSeeking = false;
    this.updateProgress();
  }

  updateProgress() {
    if (!this.el || this.isSeeking) return;
    const media = this.el.media;
    const duration = Number.isFinite(media.duration) ? media.duration : 0;
    const position = media.currentTime || 0;
    setText(this.el.elapsed, formatTime(position));
    setText(
      this.el.remaining,
      duration ? `-${formatTime(Math.max(0, duration - position))}` : "0:00",
    );
    this.el.seek.value = duration
      ? Math.round((position / duration) * 1000)
      : 0;
    this.el.seek.style.setProperty(
      "--p",
      `${duration ? Math.min(100, (position / duration) * 100) : 0}%`,
    );
  }

  updateDuration() {
    if (!this.el || !this.currentTrack) return;
    const duration = this.el.media.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    if (Math.abs((this.currentTrack.duration || 0) - duration) < 0.5) return;
    this.currentTrack.duration = duration;
    if (!this.currentTrack.ephemeral) {
      this.store.updateTrack(this.currentTrack.id, { duration });
    }
    this.renderListPane();
  }

  setVolume(value) {
    if (!this.el) return;
    this.volume = Math.min(1, Math.max(0, value));
    this.el.media.volume = this.volume;
    if (this.volume > 0 && this.muted) {
      this.muted = false;
      this.el.media.muted = false;
    }
    this.updateVolumeUI();
    this.saveSettings();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.el) this.el.media.muted = this.muted;
    this.updateVolumeUI();
    this.saveSettings();
  }

  toggleShuffle() {
    this.shuffle = !this.shuffle;
    this.updateShuffleUI();
    this.saveSettings();
  }

  cycleRepeat() {
    const index = REPEAT_MODES.indexOf(this.repeatMode);
    this.repeatMode = REPEAT_MODES[(index + 1) % REPEAT_MODES.length];
    this.updateRepeatUI();
    this.saveSettings();
  }

  toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      this.el.stage.requestFullscreen?.().catch(() => {});
    }
  }

  ensureAudioGraph() {
    if (!this.el) return;
    if (!this.audioContext) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      this.audioContext = new AudioContextClass();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.audioSource = this.audioContext.createMediaElementSource(
        this.el.media,
      );
      this.audioSource.connect(this.analyser);
      this.analyser.connect(this.audioContext.destination);
      if (this.visualizer) this.visualizer.setAnalyser(this.analyser);
    }
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }
  }

  startVisualizer() {
    if (this.visualizer) this.visualizer.start();
  }

  stopVisualizer() {
    if (this.visualizer) this.visualizer.stop();
  }

  handleMediaError() {
    if (this.disposed || !this.el || !this.currentTrack) return;
    if (this.currentTrack.kind === "image") return;
    if (!this.el.media.getAttribute("src") || !this.el.media.currentSrc) return;
    const error = this.el.media.error || { code: 0 };
    const code = Number(error.code) || 0;
    this.setStatus(
      `Cannot play ${this.currentTrack.name}: ${this.statusReasonFor(code)}`,
    );
    this.updatePlayState();
    if (this.lastErrorTrackId === this.currentTrack.id) return;
    this.lastErrorTrackId = this.currentTrack.id;
    os.dialog.alert(
      "Media Player",
      this.errorMessageFor(this.currentTrack, error),
    );
  }

  errorMessageFor(track, error) {
    const name = escapeHtml(track.name);
    const code = Number(error && error.code) || 0;
    const mediaMessage = error && error.message ? ` ${error.message}` : "";
    let cause;
    if (code === 0) cause = "The file could not be read from the file system.";
    else if (code === 4)
      cause = "This browser does not support the format or codec of this file.";
    else if (code === 3)
      cause = "The file is corrupt or uses a codec this browser cannot decode.";
    else if (code === 2)
      cause = "A network or stored link error stopped the file from loading.";
    else if (code === 1) cause = `Playback of "${name}" was stopped.`;
    else cause = "Playback failed.";
    return `Cannot play "${name}". ${cause}${mediaMessage}`;
  }

  statusReasonFor(code) {
    if (code === 0) return "The file could not be read from the file system.";
    if (code === 4) return "Format or codec not supported.";
    if (code === 3) return "File is corrupt or codec unavailable.";
    if (code === 2) return "Network or stored link error.";
    if (code === 1) return "Playback was stopped.";
    return "Playback failed.";
  }

  mediaError(code) {
    const error = new Error("MediaError");
    error.code = code;
    return error;
  }

  openFiles() {
    os.dialog
      .fileOpen({
        initialPath: this.lastPath
          ? this.lastPath.split("/").filter(Boolean)
          : ["Home"],
      })
      .then((path) => {
        if (!path) return;
        this.lastPath = splitFilePath(path).dir;
        this.importPath(path, { play: true });
      });
  }

  openFolder() {
    os.dialog.openDirectory().then(async (dir) => {
      if (!dir) return;
      this.lastPath = dir;
      const count = await this.importFolder(dir, { enqueue: true });
      if (count) {
        this.switchView("library");
        this.setStatus(
          `${count} media ${pluralize(count, "file", "files")} found`,
        );
      }
    });
  }

  importFolderToLibrary() {
    os.dialog.openDirectory().then(async (dir) => {
      if (!dir) return;
      this.lastPath = dir;
      const count = await this.importFolder(dir, { enqueue: false });
      if (count) {
        this.switchView("library");
        this.setStatus(
          `${count} media ${pluralize(count, "file", "files")} imported`,
        );
      }
    });
  }

  async importPath(fullPath, options = {}) {
    const { dir, name } = splitFilePath(fullPath);
    if (!name || !isMediaName(name)) {
      this.setStatus("Unsupported file type");
      return null;
    }
    if (!(await os.fs.exists(fullPath))) {
      this.setStatus(`${name} was not found`);
      return null;
    }
    const track = createFileTrack(dir, name);
    this.store.upsertLibraryTracks([track]);
    const stored = this.store.getTrack(track.id) || track;
    const index = this.ensureInQueue(stored);
    this.renderAll();
    if (options.play) {
      this.switchView("nowPlaying");
      await this.playQueueIndex(index);
    }
    return stored;
  }

  async importFolder(dir, options = {}) {
    const found = [];
    const walk = async (path, depth) => {
      if (depth > 6 || found.length >= MAX_FOLDER_FILES) return;
      let entries;
      try {
        entries = await os.fs.readdir(path);
      } catch {
        return;
      }
      for (const [name, entry] of Object.entries(entries || {})) {
        if (name.startsWith(".")) continue;
        const child = joinPath(path, name);
        if (entry.type !== "file") {
          await walk(child, depth + 1);
        } else if (isMediaName(name)) {
          found.push(createFileTrack(path, name, { size: entry.size || 0 }));
        }
        if (found.length >= MAX_FOLDER_FILES) break;
      }
    };
    await walk(dir, 0);
    if (!found.length) {
      this.setStatus("No media files found in this folder");
      return 0;
    }
    const result = this.store.upsertLibraryTracks(found);
    if (options.enqueue) {
      for (const track of found) {
        this.ensureInQueue(this.store.getTrack(track.id) || track);
      }
    }
    this.renderAll();
    this.setStatus(`${result.added} added, ${result.updated} updated`, 4000);
    return found.length;
  }

  playPlaylist(id) {
    const playlist = this.store.getPlaylist(id);
    if (!playlist) return;
    const tracks = playlist.items
      .map((trackId) => this.store.getTrack(trackId))
      .filter(Boolean);
    if (!tracks.length) {
      this.setStatus("Playlist is empty");
      return;
    }
    this.queue = tracks;
    this.syncQueue();
    this.switchView("nowPlaying");
    this.playQueueIndex(0);
  }

  playSelection(tracks) {
    if (!tracks.length) return;
    this.queue = tracks.map((track) => this.store.getTrack(track.id) || track);
    this.syncQueue();
    this.switchView("nowPlaying");
    this.playQueueIndex(0);
  }

  createPlaylist() {
    os.dialog
      .prompt("New Playlist", "Playlist name", "New playlist")
      .then((name) => {
        if (!name) return;
        const playlist = this.store.createPlaylist(name);
        this.renderNavPane();
        this.setCategory(`playlist:${playlist.id}`);
      });
  }

  renamePlaylist(id) {
    const playlist = this.store.getPlaylist(id);
    if (!playlist) return;
    os.dialog
      .prompt("Rename Playlist", "Playlist name", playlist.name)
      .then((name) => {
        if (!name) return;
        this.store.renamePlaylist(id, name);
        this.renderNavPane();
        this.renderLibrary();
        this.updateBreadcrumb();
      });
  }

  async deletePlaylist(id) {
    const playlist = this.store.getPlaylist(id);
    if (!playlist) return;
    const confirmed = await os.dialog.confirm(
      "Delete Playlist",
      `Delete "${playlist.name}"?`,
      "Delete",
    );
    if (!confirmed) return;
    this.store.deletePlaylist(id);
    if (this.currentPlaylistId === id) {
      this.currentPlaylistId = null;
      this.category = "music";
    }
    this.renderNavPane();
    this.switchView("library");
  }

  removeTracks(ids) {
    if (!ids.length) return;
    os.dialog
      .confirm(
        "Remove from library",
        `Remove ${ids.length} ${pluralize(ids.length, "item", "items")} from the library?`,
        "Remove",
      )
      .then((confirmed) => {
        if (!confirmed) return;
        if (this.currentTrack && ids.includes(this.currentTrack.id)) {
          this.stopAndClear();
        }
        this.store.removeLibraryTracks(ids);
        this.queue = this.queue.filter((track) => !ids.includes(track.id));
        if (this.currentTrack) {
          this.currentIndex = this.queue.findIndex(
            (track) => track.id === this.currentTrack.id,
          );
        }
        this.syncQueue();
        this.selectedIds.clear();
        this.renderAll();
      });
  }

  stopAndClear() {
    if (!this.el) return;
    this.el.media.pause();
    this.el.media.removeAttribute("src");
    this.el.media.load();
    this.el.stageImage.removeAttribute("src");
    this.currentTrack = null;
    this.currentIndex = -1;
    this.updateStage();
    this.updateTransport();
    os.window.setTitle(this.winId, "Windows Media Player");
  }

  getSelectedTracks(fallback) {
    const selected = [...this.selectedIds]
      .map((id) => this.store.getTrack(id))
      .filter(Boolean);
    if (selected.length) return selected;
    return fallback ? [fallback] : [];
  }

  selectTrack(id, additive) {
    if (additive) {
      if (this.selectedIds.has(id)) this.selectedIds.delete(id);
      else this.selectedIds.add(id);
    } else {
      this.selectedIds.clear();
      this.selectedIds.add(id);
    }
    this.updateSelectionUI();
  }

  updateSelectionUI() {
    if (!this.el) return;
    for (const row of $$("[data-track-id]", this.el.libraryContent)) {
      toggleClass(
        row,
        "is-selected",
        this.selectedIds.has(row.dataset.trackId),
      );
    }
  }

  handleLibraryClick(event) {
    const emptyOpen = event.target.closest("[data-empty-open]");
    if (emptyOpen) {
      this.openFiles();
      return;
    }
    const playlistAction = event.target.closest("[data-playlist-action]");
    if (playlistAction) {
      const action = playlistAction.dataset.playlistAction;
      if (action === "play") this.playPlaylist(this.currentPlaylistId);
      if (action === "rename") this.renamePlaylist(this.currentPlaylistId);
      if (action === "delete") this.deletePlaylist(this.currentPlaylistId);
      return;
    }
    const header = event.target.closest("[data-sort]");
    if (header) {
      this.toggleSort(header.dataset.sort);
      return;
    }
    const group = event.target.closest("[data-group]");
    if (group) {
      this.setCategory(`${group.dataset.group}:${group.dataset.groupName}`);
      return;
    }
    const star = event.target.closest("[data-star]");
    if (star) {
      event.stopPropagation();
      const trackId = star.dataset.trackId;
      const value = Number(star.dataset.star);
      if (trackId) {
        this.store.setTrackRating(trackId, value);
        this.refreshTrackRow(trackId);
      }
      return;
    }
    const row = event.target.closest("[data-track-id]");
    if (row) {
      this.selectTrack(row.dataset.trackId, event.ctrlKey || event.metaKey);
    }
  }

  handleLibraryDoubleClick(event) {
    const row = event.target.closest("[data-track-id]");
    if (row) this.playTrackById(row.dataset.trackId);
  }

  handleLibraryContextMenu(event) {
    const row = event.target.closest("[data-track-id]");
    if (!row) return;
    event.preventDefault();
    if (!this.selectedIds.has(row.dataset.trackId)) {
      this.selectTrack(row.dataset.trackId, false);
    }
    const track = this.store.getTrack(row.dataset.trackId);
    if (track) this.showTrackContextMenu(event, track);
  }

  toggleSort(key) {
    if (this.sort.key === key) {
      this.sort.dir *= -1;
    } else {
      this.sort.key = key;
      this.sort.dir = 1;
    }
    this.renderLibrary();
    this.saveSettings();
  }

  handleLibraryDragStart(event) {
    if (!this.category.startsWith("playlist:")) return;
    const row = event.target.closest("[data-track-id]");
    if (!row) return;
    const playlist = this.store.getPlaylist(this.currentPlaylistId);
    if (!playlist) return;
    const index = playlist.items.indexOf(row.dataset.trackId);
    if (index < 0) return;
    this.dragPayload = {
      type: "playlist",
      index,
      id: row.dataset.trackId,
      playlistId: playlist.id,
    };
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(
      INTERNAL_DRAG_TYPE,
      JSON.stringify(this.dragPayload),
    );
  }

  handleLibraryDragOver(event) {
    if (!this.dragPayload || this.dragPayload.type !== "playlist") return;
    if (!event.target.closest("[data-track-id]")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  handleLibraryDrop(event) {
    if (!this.dragPayload || this.dragPayload.type !== "playlist") return;
    const row = event.target.closest("[data-track-id]");
    if (!row) return;
    event.preventDefault();
    event.stopPropagation();
    const playlist = this.store.getPlaylist(this.dragPayload.playlistId);
    if (!playlist) {
      this.dragPayload = null;
      return;
    }
    const from = this.dragPayload.index;
    const to = playlist.items.indexOf(row.dataset.trackId);
    if (from !== to && to >= 0) {
      this.store.movePlaylistItem(playlist.id, from, to);
      this.renderLibrary();
    }
    this.dragPayload = null;
  }

  handleQueueDragStart(event) {
    const row = event.target.closest("[data-queue-index]");
    if (!row) return;
    this.dragPayload = { type: "queue", index: Number(row.dataset.queueIndex) };
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(
      INTERNAL_DRAG_TYPE,
      JSON.stringify(this.dragPayload),
    );
  }

  handleQueueDrop(event) {
    if (!this.dragPayload || this.dragPayload.type !== "queue") return;
    const row = event.target.closest("[data-queue-index]");
    if (!row) return;
    event.preventDefault();
    event.stopPropagation();
    const from = this.dragPayload.index;
    const to = Number(row.dataset.queueIndex);
    if (from !== to) {
      const [track] = this.queue.splice(from, 1);
      this.queue.splice(to, 0, track);
      if (this.currentIndex === from) {
        this.currentIndex = to;
      } else if (from < this.currentIndex && to >= this.currentIndex) {
        this.currentIndex -= 1;
      } else if (from > this.currentIndex && to <= this.currentIndex) {
        this.currentIndex += 1;
      }
      this.syncQueue();
      this.renderListPane();
    }
    this.dragPayload = null;
  }

  handleManageDragStart(event) {
    const row = event.target.closest("[data-manage-id]");
    if (!row) return;
    this.dragPayload = {
      type: "manage",
      list: row.dataset.manageList,
      id: row.dataset.manageId,
    };
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(
      INTERNAL_DRAG_TYPE,
      JSON.stringify(this.dragPayload),
    );
  }

  handleManageDrop(event) {
    if (!this.dragPayload || this.dragPayload.type !== "manage") return;
    const row = event.target.closest("[data-manage-id]");
    if (!row) return;
    event.preventDefault();
    event.stopPropagation();
    const list = this.dragPayload.list;
    const ids = [
      ...(list === "burn"
        ? this.store.getBurnList()
        : this.store.getSyncList()),
    ];
    const from = ids.indexOf(this.dragPayload.id);
    const to = ids.indexOf(row.dataset.manageId);
    if (from >= 0 && to >= 0 && from !== to) {
      const [item] = ids.splice(from, 1);
      ids.splice(to, 0, item);
      if (list === "burn") this.store.setBurnList(ids);
      else this.store.setSyncList(ids);
      this.renderBurn();
      this.renderSync();
      this.renderListPane();
    }
    this.dragPayload = null;
  }

  handleManageAction(list, action, id) {
    const ids = [
      ...(list === "burn"
        ? this.store.getBurnList()
        : this.store.getSyncList()),
    ];
    const index = ids.indexOf(id);
    if (index < 0) return;
    if (action === "remove") {
      ids.splice(index, 1);
    } else if (action === "up" && index > 0) {
      [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
    } else if (action === "down" && index < ids.length - 1) {
      [ids[index + 1], ids[index]] = [ids[index], ids[index + 1]];
    }
    if (list === "burn") this.store.setBurnList(ids);
    else this.store.setSyncList(ids);
    this.renderBurn();
    this.renderSync();
    this.renderListPane();
  }

  addToManage(list, ids) {
    const existing =
      list === "burn" ? this.store.getBurnList() : this.store.getSyncList();
    const merged = [...existing];
    for (const id of ids) {
      if (!merged.includes(id) && this.store.getTrack(id)) merged.push(id);
    }
    if (list === "burn") this.store.setBurnList(merged);
    else this.store.setSyncList(merged);
    this.renderBurn();
    this.renderSync();
    this.renderListPane();
    this.setStatus(`Added to ${list === "burn" ? "burn" : "sync"} list`);
  }

  addNowPlayingToManage(list) {
    const ids = this.queue
      .map((track) => track.id)
      .filter((id) => this.store.getTrack(id));
    if (!ids.length) {
      this.setStatus("Now Playing is empty");
      return;
    }
    this.addToManage(list, ids);
  }

  removeFromManage(list, id) {
    const ids = [
      ...(list === "burn"
        ? this.store.getBurnList()
        : this.store.getSyncList()),
    ].filter((item) => item !== id);
    if (list === "burn") this.store.setBurnList(ids);
    else this.store.setSyncList(ids);
    this.renderBurn();
    this.renderSync();
    this.renderListPane();
  }

  clearManage(list) {
    os.dialog
      .confirm(
        list === "burn" ? "Clear burn list" : "Clear sync list",
        "Remove every item from this list?",
        "Clear",
      )
      .then((confirmed) => {
        if (!confirmed) return;
        if (list === "burn") this.store.setBurnList([]);
        else this.store.setSyncList([]);
        this.renderBurn();
        this.renderSync();
        this.renderListPane();
      });
  }

  removeQueueIndex(index) {
    if (index < 0 || index >= this.queue.length) return;
    const removingCurrent = index === this.currentIndex;
    this.queue.splice(index, 1);
    if (removingCurrent) {
      this.stopAndClear();
    } else if (index < this.currentIndex) {
      this.currentIndex -= 1;
    }
    this.syncQueue();
    this.renderListPane();
    this.updateTransport();
  }

  clearCurrentList() {
    if (this.view === "burn") {
      this.clearManage("burn");
      return;
    }
    if (this.view === "sync") {
      this.clearManage("sync");
      return;
    }
    os.dialog
      .confirm(
        "Clear Now Playing",
        "Remove every item from Now Playing?",
        "Clear",
      )
      .then((confirmed) => {
        if (!confirmed) return;
        this.stopAndClear();
        this.queue = [];
        this.store.setQueueIds([]);
        this.renderListPane();
        this.updateTransport();
      });
  }

  toggleListPane() {
    const collapsed = this.el.app.classList.toggle("wmp-list-collapsed");
    toggleClass(this.el.playlistToggle, "is-active", !collapsed);
    setHTML(
      $(".wmp-list-collapse", this.win),
      `<i class="fas fa-chevron-${collapsed ? "left" : "right"}"></i>`,
    );
    this.saveSettings();
  }

  showMenuBar(trigger, name) {
    const rect = trigger.getBoundingClientRect();
    const items = this.menuBarItems()[name] || [];
    this.showContextMenu(items, rect.left, rect.bottom);
  }

  menuBarItems() {
    const item = (label, action) => ({ label, action });
    return {
      file: [
        item("Open files...\tCtrl+O", () => this.openFiles()),
        item("Open folder...\tCtrl+Shift+O", () => this.openFolder()),
      ],
      view: [
        item("Media Library", () => this.switchView("library")),
        item("Now Playing", () => this.switchView("nowPlaying")),
        { separator: true },
        item("Details", () => this.handleViewSwitch("details")),
        item("Tiles", () => this.handleViewSwitch("tiles")),
        { separator: true },
        item("Show Now Playing list", () => this.toggleListPane()),
        item("Full Screen", () => this.toggleFullscreen()),
      ],
      play: [
        item("Play / Pause", () => this.togglePlay()),
        item("Stop", () => this.stop()),
        item("Previous", () => this.previous()),
        item("Next", () => this.next()),
        { separator: true },
        item("Shuffle", () => this.toggleShuffle()),
        item("Repeat", () => this.cycleRepeat()),
      ],
      tools: [
        item("Burn", () => this.switchView("burn")),
        item("Sync", () => this.switchView("sync")),
        item("Rip", () => this.switchView("rip")),
      ],
      help: [item("About Windows Media Player", () => this.showAbout())],
    };
  }

  showAppMenu(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    this.showContextMenu(
      [
        {
          label: "Open files",
          icon: "folder-open",
          action: () => this.openFiles(),
        },
        {
          label: "Open folder",
          icon: "folder-plus",
          action: () => this.openFolder(),
        },
        { separator: true },
        {
          label: "Create playlist",
          icon: "plus",
          action: () => this.createPlaylist(),
        },
        {
          label: "Clear now playing",
          icon: "trash",
          action: () => this.clearCurrentList(),
        },
        { separator: true },
        {
          label: "About Media Player",
          icon: "circle-info",
          action: () => this.showAbout(),
        },
      ],
      rect.left,
      rect.bottom + 4,
    );
  }

  showOrganizeMenu(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    this.showContextMenu(
      [
        {
          label: "Add folder to library",
          icon: "folder-plus",
          action: () => this.importFolderToLibrary(),
        },
        {
          label: "Open files",
          icon: "folder-open",
          action: () => this.openFiles(),
        },
        { separator: true },
        {
          label: "Clear now playing",
          icon: "trash",
          action: () => this.clearCurrentList(),
        },
      ],
      rect.left,
      rect.bottom + 4,
    );
  }

  showStreamMenu(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    this.showContextMenu(
      [
        {
          label: "Streaming is not available in this build",
          icon: "tower-broadcast",
          disabled: true,
        },
      ],
      rect.left,
      rect.bottom + 4,
    );
  }

  showTrackContextMenu(event, track) {
    const selected = this.getSelectedTracks(track);
    const ids = selected.map((item) => item.id);
    const persistentIds = selected
      .filter((item) => !item.ephemeral)
      .map((item) => item.id);
    const items = [
      {
        label: selected.length > 1 ? `Play ${selected.length} items` : "Play",
        icon: "play",
        action: () => this.playSelection(selected),
      },
      {
        label: "Add to Now Playing",
        icon: "list",
        action: () => {
          for (const item of selected) this.ensureInQueue(item);
          this.renderListPane();
          this.setStatus("Added to Now Playing");
        },
      },
      { separator: true },
    ];
    if (persistentIds.length) {
      for (const playlist of this.store.playlists) {
        items.push({
          label: `Add to ${playlist.name}`,
          icon: "list",
          action: () => {
            const count = this.store.addTracksToPlaylist(
              playlist.id,
              persistentIds,
            );
            this.setStatus(`${count} added to ${playlist.name}`);
          },
        });
      }
      items.push(
        {
          label: "Add to burn list",
          icon: "compact-disc",
          action: () => this.addToManage("burn", persistentIds),
        },
        {
          label: "Add to sync list",
          icon: "rotate",
          action: () => this.addToManage("sync", persistentIds),
        },
      );
    }
    items.push(
      { separator: true },
      {
        label: "Properties",
        icon: "circle-info",
        action: () => this.showProperties(track),
      },
      {
        label: "Remove from library",
        icon: "trash",
        danger: true,
        action: () => this.removeTracks(ids),
      },
    );
    this.showContextMenu(items, event.clientX, event.clientY);
  }

  async showProperties(track) {
    const rows = [
      ["Title", track.title],
      ["Artist", track.artist || "Unknown"],
      ["Album", track.album || "Unknown"],
      ["Genre", track.genre || "Unknown"],
      ["Kind", track.kind],
      ["Duration", track.duration ? formatTime(track.duration) : "Unknown"],
      ["Size", track.size ? formatSize(track.size) : "Unknown"],
      ["File", track.ephemeral ? track.name : joinPath(track.dir, track.name)],
    ];
    const message = rows
      .map(
        ([label, value]) =>
          `<b>${escapeHtml(label)}:</b> ${escapeHtml(String(value))}`,
      )
      .join("<br>");
    await os.dialog.alert("Properties", message);
  }

  showAbout() {
    showAboutDialog({
      title: "Windows Media Player",
      version: "12.0",
      description:
        "YukiOS Media Player. Play music, video and pictures, build a library and manage playlists.",
      icon: "fas fa-play-circle",
      iconType: "fontawesome",
    });
  }

  showContextMenu(items, x, y) {
    if (!this.el) return;
    this.contextItems = items;
    const markup = items
      .map((item, index) => {
        if (item.separator) return `<div class="wmp-menu-separator"></div>`;
        const icon = item.icon ? `fa-${item.icon}` : "fa-angle-right";
        return `<button class="wmp-menu-item${item.danger ? " is-danger" : ""}" data-menu-index="${index}" ${item.disabled ? "disabled" : ""}><i class="fas ${icon}"></i><span>${escapeHtml(item.label)}</span></button>`;
      })
      .join("");
    setHTML(this.el.contextMenu, markup);
    const rect = this.el.app.getBoundingClientRect();
    const width = 230;
    const height = Math.min(340, items.length * 30 + 10);
    const left = Math.max(4, Math.min(x - rect.left, rect.width - width - 4));
    const top = Math.max(4, Math.min(y - rect.top, rect.height - height - 4));
    setStyle(this.el.contextMenu, { left: `${left}px`, top: `${top}px` });
    this.el.contextMenu.classList.add("is-open");
  }

  hideContextMenu() {
    if (!this.el) return;
    this.el.contextMenu.classList.remove("is-open");
    this.contextItems = [];
  }
}
