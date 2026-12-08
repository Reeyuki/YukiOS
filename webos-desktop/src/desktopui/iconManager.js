import {
  isImageFile,
  buildFileIconHTML,
  openFileWith,
  readFileAsDataURL,
  generateThumbnail,
  resolveFileIcon,
} from "../fileDisplay.js";
import { FileKind } from "../shared/fileKindDetector.js";

import { resolveIconUrl } from "../shared/assetResolver.js";
import { resolveDesktopIcon } from "../shared/iconUtils.js";
import { getEffectiveIcon } from "../shared/iconPack.js";
import { decodeFileContent } from "../utils/utils.js";
import { BusEvents } from "../core/EventBus.js";
import { Achievements } from "../achievements.js";
import { makeDraggable } from "../shared/dragUtils.js";

import {
  $,
  $$,
  createElement,
  setHTML,
  setText,
  setStyle,
} from "../shared/domUtils.js";
import { StorageKeys, os, MODES } from "../framework.js";
import {
  isPhysicsChaosActive,
  notePhysicsDrag,
  releasePhysicsBody,
} from "../shared/desktopPhysics.js";

const HARDCODED_DESKTOP_ICONS = [
  { app: "explorerApp", name: "Files", icon: "static/icons/explorerwin11.png" },
  {
    app: "systemAppsApp",
    name: "System Apps",
    icon: "papirus:apps/utilities-tweak-tool",
  },
  {
    app: "browserApp",
    name: "Browser",
    icon: resolveIconUrl("static/icons/chrome.webp"),
  },
  { app: "notepadApp", name: "Notepad", icon: "static/icons/notepad.webp" },
  { app: "room3dApp", name: "3D Room", icon: "static/icons/3dyukios.webp" },
  { app: "craxgptApp", name: "CraxGPT", icon: "papirus:apps/gnome-robots" },
  {
    app: "shittifyApp",
    name: "Evil Spotify",
    icon: "static/icons/shittify.webp",
  },
  { app: "steamApp", name: "Yuki Steam", icon: "papirus:apps/steam" },
  { app: "discordApp", name: "Discord", icon: "papirus:apps/discord" },
  {
    app: "geometryTodayApp",
    name: "Cloud Gaming (Geometry Today)",
    icon: "papirus:apps/preferences-desktop-gaming",
  },
  {
    app: "spriteFusionApp",
    name: "SpriteFusion Destroy",
    icon: "static/icons/spritefusion.ico",
  },
  { app: "codeRedApp", name: "Code Red", icon: "icons/codered.svg" },
  {
    app: "feralHarbor",
    name: "Feral Harbor",
    icon: "static/icons/feralHarbor.webp",
  },
];

export class IconManager {
  constructor(
    desktop,
    fs,
    positionHelper,
    positionStore,
    selectionManager,
    notepadApp,
    explorerApp,
    dragDropManager,
  ) {
    this.desktop = desktop;
    this.fs = fs;
    this.positionHelper = positionHelper;
    this.positionStore = positionStore;
    this.selectionManager = selectionManager;
    this.notepadApp = notepadApp;
    this.explorerApp = explorerApp;
    this.dragDropManager = dragDropManager;
    this.thumbnailCache = new Map();
    this.pendingIcons = new Set();
    this.pendingFolders = new Set();
  }

  makeIconInteractable(icon, ignoreDrag = false) {
    icon.draggable = false;
    setStyle(icon, {
      userSelect: "none",
      webkitUserDrag: "none",
      cursor: "default",
    });
    if (!ignoreDrag) this.setupInteractDrag(icon);
    this.attachIconEvents(icon);
  }

  attachIconEvents(icon) {
    icon.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      // Let the browser paint the click feedback first; launching an app can
      // be heavy and would otherwise block the next frame (poor INP).
      requestAnimationFrame(() =>
        setTimeout(() => {
          if (icon.classList.contains("folder-icon")) {
            this.openFolder(icon.dataset.folderName);
          } else if (icon.dataset.app) {
            os.storage.set(
              StorageKeys.launchTimePrefix + icon.dataset.app,
              Date.now(),
            );
            const extra = icon.dataset.steamGameId
              ? { steamGameId: icon.dataset.steamGameId }
              : null;
            os.app.launch(icon.dataset.app, false, extra);
          } else if (icon.dataset.fileName) {
            this.openDesktopFile(icon.dataset.fileName);
          }
        }, 0),
      );
    });
    icon.addEventListener("mousedown", (e) =>
      this.handleIconSelection(icon, e.ctrlKey),
    );
  }

  async openFolder(folderName) {
    this.explorerApp.open(["Desktop", folderName]);
  }

  handleIconSelection(icon, isCtrlKey) {
    if (!isCtrlKey) {
      if (!this.selectionManager.has(icon)) {
        this.selectionManager.clear();
        this.selectionManager.add(icon);
      }
    } else {
      this.selectionManager.toggle(icon);
    }
    if (
      this.dragDropManager &&
      this.dragDropManager.desktop &&
      this.dragDropManager.desktop.lastFocusedContext !== undefined
    ) {
      this.dragDropManager.desktop.lastFocusedContext = "desktop";
    }
    $$(".icon.selectable").forEach((i) => {
      if (!this.selectionManager.has(i)) {
        setStyle(i, { zIndex: "", opacity: "", cursor: "" });
      }
    });
  }

  setupInteractDrag(icon) {
    const restrictToDesktop = {
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
    };

    if (!this.dragDropManager) {
      return makeDraggable(icon, {
        start: () => {
          this.dragStart();
        },
        move: (e, dx, dy) => {
          this.dragMove(dx, dy);
          if (isPhysicsChaosActive())
            this.selectionManager.forEach((i) => notePhysicsDrag(i));
        },
        end: () => this.dragEnd(),
      });
    }
    return makeDraggable(icon, {
      start: (e) => {
        this.dragStartEvent = e;
        this.dragDropManager.onDragStart();
      },
      move: (e, dx, dy, clientX, clientY) => {
        this.dragDropManager.onDragMove({ dx, dy, clientX, clientY });
        if (isPhysicsChaosActive())
          this.selectionManager.forEach((i) => notePhysicsDrag(i));
      },
      end: () => {
        if (isPhysicsChaosActive()) {
          this.selectionManager.forEach((i) => releasePhysicsBody(i));
          return;
        }
        this.dragDropManager.onDragEnd();
      },
    });
  }

  dragStart() {
    this.selectionManager.forEach((icon) =>
      setStyle(icon, { opacity: "0.7", zIndex: "1200", cursor: "move" }),
    );
  }

  dragMove(dx, dy) {
    this.selectionManager.forEach((icon) => {
      const leftRaw = parseFloat(icon.style.left);
      const topRaw = parseFloat(icon.style.top);
      const leftBase = Number.isFinite(leftRaw) ? leftRaw : 0;
      const topBase = Number.isFinite(topRaw) ? topRaw : 0;
      this.positionHelper.setPosition(
        icon,
        Math.max(0, leftBase + dx),
        Math.max(0, topBase + dy),
      );
    });
  }

  dragEnd() {
    const chaos = isPhysicsChaosActive();
    this.selectionManager.forEach((icon) => {
      if (chaos) {
        releasePhysicsBody(icon);
        setStyle(icon, { opacity: "1", zIndex: "1", cursor: "default" });
        return;
      }
      this.positionHelper.snap(icon);
      setStyle(icon, { opacity: "1", zIndex: "1", cursor: "default" });
      const leftRaw = parseFloat(icon.style.left);
      const topRaw = parseFloat(icon.style.top);
      const leftVal = Number.isFinite(leftRaw) ? leftRaw : 0;
      const topVal = Number.isFinite(topRaw) ? topRaw : 0;
      const { col, row } = this.positionHelper.pixelsToCell(leftVal, topVal);
      const saved = this.positionStore.load();
      saved[this.positionStore.getKey(icon)] = { col, row };
      this.positionStore.save(saved);
    });
  }

  async createFolderIcon(folderName) {
    if ($(`.folder-icon[data-folder-name="${CSS.escape(folderName)}"]`)) return;
    if (this.pendingFolders.has(folderName)) return;
    this.pendingFolders.add(folderName);
    try {
      if ($(`.folder-icon[data-folder-name="${CSS.escape(folderName)}"]`))
        return;
      const folderIcon = createElement("div", {
        className: "icon selectable folder-icon",
      });
      folderIcon.dataset.folderName = folderName;
      folderIcon.dataset.rawIcon = "static/icons/explorerwin11.png";
      setHTML(
        folderIcon,
        `<img src="${resolveIconUrl("static/icons/explorerwin11.png")}"><div title="${folderName.replace(/"/g, "&quot;")}">${folderName}</div>`,
      );
      const saved = this.positionStore.load();
      const key = this.positionStore.getKey(folderIcon);
      if (saved[key])
        this.positionHelper.placeAtCell(
          folderIcon,
          saved[key].col,
          saved[key].row,
          folderIcon,
        );
      else this.positionHelper.snap(folderIcon);
      this.desktop.appendChild(folderIcon);
      this.makeIconInteractable(folderIcon);
      return folderIcon;
    } finally {
      this.pendingFolders.delete(folderName);
    }
  }

  async createDesktopFileIcon(fileName, itemData = null) {
    if ($(`.desktop-file-icon[data-file-name="${CSS.escape(fileName)}"]`))
      return;
    if (this.pendingIcons.has(fileName)) return;
    this.pendingIcons.add(fileName);
    try {
      const displayName = fileName.endsWith(".desktop")
        ? fileName.slice(0, -8)
        : fileName;

      if (!itemData || !itemData.type) {
        try {
          const folder = await os.fs.readdir(["Desktop"]);
          if (folder[fileName]) itemData = folder[fileName];
        } catch {}
      }

      if (fileName.endsWith(".desktop")) {
        let iconSrc = null;
        try {
          const raw = await this.fs.getFileContent(["Desktop"], fileName);
          const parsed = JSON.parse(raw);
          iconSrc = resolveDesktopIcon(raw, fileName);
          if ($(`.desktop-file-icon[data-file-name="${CSS.escape(fileName)}"]`))
            return;
          const iconHTML = buildFileIconHTML(fileName, {
            storedIcon: iconSrc,
            size: 64,
            radius: 12,
          });
          const icon = createElement("div", {
            className: "icon selectable desktop-file-icon",
          });
          icon.dataset.fileName = fileName;
          icon.dataset.filePath = "Desktop";
          if (parsed && parsed.app) icon.dataset.app = parsed.app;
          if (parsed && parsed.steamGameId)
            icon.dataset.steamGameId = parsed.steamGameId;
          if (iconSrc) icon.dataset.rawIcon = iconSrc;
          else if (parsed && parsed.path) icon.dataset.rawIcon = parsed.path;
          setHTML(
            icon,
            `${iconHTML}<div title="${displayName.replace(/"/g, "&quot;")}">${displayName}</div>`,
          );
          const saved = this.positionStore.load();
          const key = this.positionStore.getKey(icon);
          if (saved[key])
            this.positionHelper.placeAtCell(
              icon,
              saved[key].col,
              saved[key].row,
              icon,
            );
          else this.positionHelper.snap(icon);
          this.desktop.appendChild(icon);
          this.makeIconInteractable(icon);
          return icon;
        } catch {}
        return;
      }

      let thumbnailSrc = null;
      if (isImageFile(fileName)) {
        const cacheKey = "Desktop/" + fileName;
        const cached = this.thumbnailCache.get(cacheKey);
        if (cached) {
          thumbnailSrc = cached;
        } else {
          try {
            const content = await this.fs.getFileContent(["Desktop"], fileName);
            if (content) {
              const src =
                content instanceof Blob
                  ? await readFileAsDataURL(content)
                  : content;
              thumbnailSrc = await generateThumbnail(src);
              if (thumbnailSrc) this.thumbnailCache.set(cacheKey, thumbnailSrc);
            }
          } catch (e) {
            console.error("Failed to load image thumbnail:", e);
          }
        }
      }

      if ($(`.desktop-file-icon[data-file-name="${CSS.escape(fileName)}"]`))
        return;
      let storedIconValue = null;
      if (
        itemData?.faIcon !== undefined &&
        itemData.faIcon !== null &&
        itemData.faIcon !== ""
      ) {
        storedIconValue = itemData.faIcon;
      } else if (
        itemData?.icon !== undefined &&
        itemData.icon !== null &&
        itemData.icon !== ""
      ) {
        storedIconValue = itemData.icon;
      }
      const iconHTML = buildFileIconHTML(fileName, {
        thumbnailSrc,
        storedIcon: storedIconValue,
        isFolder: false,
        size: 64,
        radius: 12,
      });
      const icon = createElement("div", {
        className: "icon selectable desktop-file-icon",
      });
      icon.dataset.fileName = fileName;
      icon.dataset.filePath = "Desktop";
      if (storedIconValue) icon.dataset.rawIcon = storedIconValue;
      setHTML(
        icon,
        `${iconHTML}<div title="${displayName.replace(/"/g, "&quot;")}">${displayName}</div>`,
      );

      const saved = this.positionStore.load();
      const key = this.positionStore.getKey(icon);
      if (saved[key])
        this.positionHelper.placeAtCell(
          icon,
          saved[key].col,
          saved[key].row,
          icon,
        );
      else this.positionHelper.snap(icon);
      this.desktop.appendChild(icon);
      this.makeIconInteractable(icon);

      return icon;
    } finally {
      this.pendingIcons.delete(fileName);
    }
  }

  async openDesktopFile(fileName) {
    if (fileName.endsWith(".desktop")) {
      try {
        const raw = await this.fs.getFileContent(["Desktop"], fileName);
        const content = JSON.parse(raw);
        if (content && content.app) {
          os.app.launch(content.app);
          return;
        } else if (content && content.type === "youtube-embed") {
          this.openYouTubeEmbedDesktop(content);
          return;
        }
      } catch (e) {
        console.error("Failed to parse desktop file JSON:", e);
      }
    }
    await openFileWith({ name: fileName, path: ["Desktop"] });
  }

  openYouTubeEmbedDesktop(content) {
    const winId = `yt-embed-${Date.now()}`;
    const effectiveName =
      content.name !== undefined && content.name !== null && content.name !== ""
        ? content.name
        : "YouTube Embed";
    const win = os.window.create(winId, effectiveName, "800px", "600px");

    const base = content.nocookie
      ? "https://www.youtube-nocookie.com"
      : "https://www.youtube.com";
    const params = new URLSearchParams();
    if (content.autoplay) params.set("autoplay", "1");
    if (!content.controls) params.set("controls", "0");
    if (content.mute && content.autoplay) params.set("mute", "1");
    if (content.startSeconds > 0)
      params.set("start", String(content.startSeconds));
    if (content.endSeconds > 0) params.set("end", String(content.endSeconds));
    if (content.loop) params.set("loop", "1");
    params.set("rel", "0");

    let embedUrl;
    if (content.kind === "playlist" && content.playlistId) {
      params.set("list", content.playlistId);
      embedUrl = `${base}/embed/videoseries?${params.toString()}`;
    } else if (content.kind === "video" && content.videoId) {
      if (content.loop) params.set("playlist", content.videoId);
      embedUrl = `${base}/embed/${encodeURIComponent(content.videoId)}?${params.toString()}`;
    } else {
      os.notify.send(
        "Invalid YouTube embed data",
        "Missing videoId or playlistId",
      );
      return;
    }

    win.innerHTML = `
      <div class="window-header">
        <span>${effectiveName}</span>
        ${os.window.getWindowControls()}
      </div>
      <div class="window-content" style="width:100%; height:100%; overflow:hidden; display:flex; align-items:center; justify-content:center; background:#000;">
        <iframe src="${embedUrl}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" style="width:100%; height:100%; border:none;"></iframe>
      </div>
    `;
  }

  async editDesktopFileWithNotepad(fileName) {
    try {
      const content = await decodeFileContent(
        await this.fs.getFileContent(["Desktop"], fileName),
      );
      if (this.notepadApp?.open) {
        this.notepadApp.open(fileName, content, ["Desktop"]);
      }
    } catch (e) {
      console.error("Failed to open desktop file in Notepad:", e);
      os.notify.send(`Could not open "${fileName}"`);
    }
  }

  async saveToWallpapers(name, content, kind, icon) {
    os.events.emit(BusEvents.ACHIEVEMENT_TRIGGER, {
      achievementId: Achievements.PersonalSpace,
    });

    const wallpapersPath = ["Pictures", "Wallpapers"];
    await os.fs.mkdir(wallpapersPath);
    const hasIcon = icon !== undefined && icon !== null && icon !== "";
    const safeIcon =
      kind === FileKind.IMAGE
        ? "@content"
        : hasIcon
          ? icon
          : resolveIconUrl("static/icons/explorerwin11.png");
    await os.fs.write([...wallpapersPath, name], content, {
      kind,
      icon: safeIcon,
    });
  }

  addFiles() {
    const input = createElement("input", {
      attributes: { type: "file", multiple: "true" },
    });
    input.addEventListener("change", async () => {
      const files = Array.from(input.files);
      if (!files.length) return;
      await this.explorerApp.handleFileUpload(files, false, null, null);
      $$(".folder-icon, .desktop-file-icon").forEach((i) => i.remove());
      await this.loadDesktopItems();
    });
    input.click();
  }

  async initializeDesktopFiles() {
    const hideDesktopIcons =
      os.storage.get(StorageKeys.hideDesktopIcons) === "true";
    if (hideDesktopIcons) return;

    await os.fs.mkdir(["Desktop"]);
    const saved = this.positionStore.load();

    const fragment = document.createDocumentFragment();
    const regularIcons = [];
    const createdIcons = [];

    const isMacMode = os.modes.isActive(MODES.MAC);

    for (const def of HARDCODED_DESKTOP_ICONS) {
      const icon = createElement("div", { className: "icon selectable" });
      icon.dataset.app = def.app;
      icon.dataset.rawIcon = def.icon;
      const effective = getEffectiveIcon(def.icon);
      if (typeof effective === "string" && effective.startsWith("papirus:")) {
        const img = createElement("img", {
          attributes: { src: resolveIconUrl(effective) },
        });
        img.className = "papirus-icon papirus-icon--48";
        icon.appendChild(img);
      } else if (typeof effective === "string" && effective.startsWith("fa")) {
        const i = createElement("i", { className: effective });
        icon.appendChild(i);
      } else {
        const img = createElement("img", {
          attributes: { src: resolveIconUrl(effective) },
        });
        icon.appendChild(img);
      }

      const label = createElement("div", { text: def.name });
      icon.appendChild(label);

      const fileName = `${def.name}.desktop`;
      icon.dataset.fileName = fileName;

      const key = this.positionStore.getKey(icon);
      if (saved[key]) {
        this.positionHelper.placeAtCell(
          icon,
          saved[key].col,
          saved[key].row,
          icon,
        );
      } else {
        regularIcons.push(icon);
      }

      fragment.appendChild(icon);
      createdIcons.push(icon);
    }

    let occupied = null;
    if (regularIcons.length) {
      if (isMacMode) {
        occupied = this.positionHelper.layoutMacVerticalSync(
          regularIcons,
          occupied,
        );
      } else {
        occupied = this.positionHelper.layoutSync(
          regularIcons,
          false,
          occupied,
        );
      }
    }
    this.desktop.appendChild(fragment);
    createdIcons.forEach((icon) => this.makeIconInteractable(icon));

    for (const def of HARDCODED_DESKTOP_ICONS) {
      const fileName = `${def.name}.desktop`;
      await os.fs.write(
        ["Desktop", fileName],
        JSON.stringify({ app: def.app, name: def.name, path: def.icon }),
      );
    }

    await this.loadDesktopItems();
  }

  async loadDesktopItems() {
    const hideDesktopIcons =
      os.storage.get(StorageKeys.hideDesktopIcons) === "true";
    if (hideDesktopIcons) return;

    const desktopFolder = await os.fs.readdir(["Desktop"]);
    for (const [name, itemData] of Object.entries(desktopFolder)) {
      if (!itemData.type) {
        this.createFolderIcon(name);
      } else if (itemData.type === "file") {
        if (name.endsWith(".desktop")) {
          const label = name.replace(".desktop", "");
          const isHardcoded = $$(
            ".icon.selectable:not(.desktop-file-icon)",
          ).some(
            (i) =>
              i.querySelector("div:last-child")?.textContent?.trim() === label,
          );

          if (isHardcoded) continue;
        }
        this.createDesktopFileIcon(name, itemData);
      }
    }
  }
}

os.events.on("icon-pack-changed", () => {
  $$(".icon.selectable").forEach((el) => {
    if (el.classList.contains("desktop-file-icon")) {
      const raw = el.dataset.rawIcon;
      if (!raw) return;
      const fileName = el.dataset.fileName;
      if (!fileName) return;
      const label = el.querySelector("div:last-child");
      if (!label) return;
      const newHTML = buildFileIconHTML(fileName, {
        storedIcon: raw,
        size: 64,
        radius: 12,
      });
      Array.from(el.children).forEach((c) => {
        if (c !== label) c.remove();
      });
      const temp = createElement("div");
      temp.innerHTML = newHTML;
      while (temp.firstChild) el.insertBefore(temp.firstChild, label);
      return;
    }
    const raw =
      el.dataset.rawIcon ||
      (el.dataset.app &&
        HARDCODED_DESKTOP_ICONS.find((d) => d.app === el.dataset.app)?.icon);
    if (!raw) return;
    const effective = getEffectiveIcon(raw);
    const existing = el.querySelector("img, i, svg");
    if (existing) existing.remove();
    const isPapirus =
      typeof effective === "string" && effective.startsWith("papirus:");
    let newIcon;
    if (isPapirus) {
      newIcon = createElement("img", {
        attributes: { src: resolveIconUrl(effective) },
      });
      newIcon.className = "papirus-icon papirus-icon--48";
    } else if (typeof effective === "string" && effective.startsWith("fa")) {
      newIcon = createElement("i", { className: effective });
    } else {
      newIcon = createElement("img", {
        attributes: { src: resolveIconUrl(effective) },
      });
    }
    el.prepend(newIcon);
  });
});
