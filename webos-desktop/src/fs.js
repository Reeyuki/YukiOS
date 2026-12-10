import { CDN_BASES, resolveIconUrl } from "./shared/assetResolver.js";
import { audioMixer } from "./audioMixer.js";
import { StorageAdapter } from "./fs/StorageAdapter.js";
import { ElectronFSAdapter } from "./fs/ElectronFSAdapter.js";
import { MetadataManager } from "./fs/MetadataManager.js";
import { PathResolver } from "./fs/PathResolver.js";
import {
  FileKind,
  inferKind,
  mimeFromName,
  isBinaryName,
} from "./shared/fileKindDetector.js";
import { BlobStorage } from "./fs/BlobStorage.js";
import { TrashManager } from "./fs/TrashManager.js";
import { MountManager } from "./fs/MountManager.js";
import { StorageKeys, os } from "./framework.js";
import {
  aliasSystemDir,
  fetchSystemFileContent,
  isSystemPath,
  listSystemFolder,
  removeSystemOverride,
  requireLibraryEntry,
  syncSystemOverrideAfterWrite,
  toSystemRelPath,
  withRootSystemEntry,
} from "./fs/SystemLibrary.js";
import { parseBool, isBlobLike } from "./utils/utils.js";
import { ISOFileSystem } from "./isoFS.js";
import {
  DEFAULT_WALLPAPER_FILES,
  WALLPAPER_STATIC_DIR,
} from "./wallpaperConfig.js";

const DEFAULT_STATICALLY_GH_BASE = CDN_BASES.MAIN;

function defaultWallpaperUrl(nameOrPath) {
  if (typeof nameOrPath !== "string") return nameOrPath;
  if (nameOrPath.startsWith("http://") || nameOrPath.startsWith("https://"))
    return nameOrPath;
  if (nameOrPath.startsWith(WALLPAPER_STATIC_DIR))
    return `${DEFAULT_STATICALLY_GH_BASE}${nameOrPath}`;
  return `${DEFAULT_STATICALLY_GH_BASE}${WALLPAPER_STATIC_DIR}${nameOrPath}`;
}

const WALLPAPER_STATICALLY_GH_BASE = CDN_BASES.MAIN;

const DEFAULT_TILING_CONFIG = JSON.stringify(
  {
    enabled: false,
    gaps: { inner: 5, outer: 10 },
    split_ratio: 0.5,
    border_width: 2,
    border_radius: 4,
    resize_delta: 0.05,
    animation_duration: 200,
    animation_easing: "ease",
    mouse_resize: true,
    config_poll_interval: 3000,
    workspace_switch_delay: 320,
    resize_debounce: 150,
  },
  null,
  2,
);

export const defaultStorage = {
  Desktop: {},
  Documents: {
    "INFO.txt": {
      type: "file",
      content:
        "Welcome aboard!\n\nYou can write and save text files using the Notepad app.",
      kind: FileKind.TEXT,
      icon: "static/icons/notepad.webp",
    },
    "YukiOS.md": {
      type: "file",
      content:
        typeof __README_CONTENT__ !== "undefined"
          ? __README_CONTENT__
          : "# YukiOS\n",
      kind: FileKind.TEXT,
      icon: "static/icons/notepad.webp",
    },
    "Monocraft.ttf": {
      type: "file",
      content:
        "https://gcore.jsdelivr.net/gh/IdreesInc/Monocraft@main/dist/Monocraft-ttf/Monocraft.ttf",
      kind: FileKind.FONT,
      icon: "fas fa-font",
    },
  },
  Music: {
    "new_look_mii_maker_lofi_mix.mp3": {
      type: "file",
      content: resolveIconUrl("static/audio/new_look_mii_maker_lofi_mix.opus"),
      kind: FileKind.AUDIO,
      icon: "static/icons/spot.webp",
    },
  },
  Pictures: {
    "gandalf.gif": {
      type: "file",
      content: resolveIconUrl("static/gandalf.gif"),
      kind: FileKind.IMAGE,
      icon: resolveIconUrl("static/gandalf.gif"),
    },
    Wallpapers: {
      "wallpaper1.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper1.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper1.webp"),
      },
      "wallpaper2.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper2.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper2.webp"),
      },
      "wallpaper3.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper3.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper3.webp"),
      },
      "wallpaper4.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper4.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper4.webp"),
      },
      "wallpaper5.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper5.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper5.webp"),
      },
      "wallpaper6.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper6.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper6.webp"),
      },
      "wallpaper7.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper7.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper7.webp"),
      },
      "wallpaper8.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper8.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper8.webp"),
      },
      "wallpaper9.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper9.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper9.webp"),
      },
      "wallpaper10.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper10.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper10.webp"),
      },
      "wallpaper11.webp": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper11.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper11.webp"),
      },
      "wallpaper12.png": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper12.png"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper12.png"),
      },
      "wallpaper13.png": {
        type: "file",
        content: defaultWallpaperUrl("wallpaper13.png"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("wallpaper13.png"),
      },
      "mint.webp": {
        type: "file",
        content: defaultWallpaperUrl("mint.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("mint.webp"),
      },
      "redwin10.jpg": {
        type: "file",
        content: defaultWallpaperUrl("redwin10.jpg"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("redwin10.jpg"),
      },
      "win7.webp": {
        type: "file",
        content: defaultWallpaperUrl("win7.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("win7.webp"),
      },
      "win10.webp": {
        type: "file",
        content: defaultWallpaperUrl("win10.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("win10.webp"),
      },
      "win11.webp": {
        type: "file",
        content: defaultWallpaperUrl("win11.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("win11.webp"),
      },
      "windows-xp-bliss.webp": {
        type: "file",
        content: defaultWallpaperUrl("windows-xp-bliss.webp"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("windows-xp-bliss.webp"),
      },
      "corndog.jpg": {
        type: "file",
        content: defaultWallpaperUrl("corndog.jpg"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("corndog.jpg"),
      },
      "end_4.jpg": {
        type: "file",
        content: defaultWallpaperUrl("end_4.jpg"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("end_4.jpg"),
      },
      "Kath.jpg": {
        type: "file",
        content: defaultWallpaperUrl("Kath.jpg"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("Kath.jpg"),
      },
      "Meptl.png": {
        type: "file",
        content: defaultWallpaperUrl("Meptl.png"),
        kind: FileKind.IMAGE,
        icon: defaultWallpaperUrl("Meptl.png"),
      },
    },
  },
  Videos: {
    "flymetothemoon.mp4": {
      type: "file",
      content: resolveIconUrl("static/flymetothemoon.mp4"),
      kind: FileKind.VIDEO,
      icon: resolveIconUrl("static/flymetothemoon-preview.webp"),
    },
    "mediaplayer.mp4": {
      type: "file",
      content: resolveIconUrl("static/mediaplayer.mp4"),
      kind: FileKind.VIDEO,
      icon: resolveIconUrl("static/mediaplayer-preview.webp"),
    },
    "serial-experiments-lain.mp4": {
      type: "file",
      content: resolveIconUrl(
        "https://gcore.jsdelivr.net/gh/Reeyuki/ringracers@main/l.mp4",
      ),
      kind: FileKind.VIDEO,
      icon: resolveIconUrl(
        "https://gcore.jsdelivr.net/gh/Yangmoooo/lain-sddm-theme@master/VisLain.gif",
      ),
    },
  },
  Config: {
    yukiOs: {
      "tiling.conf": {
        type: "file",
        content: DEFAULT_TILING_CONFIG,
        kind: FileKind.TEXT,
        icon: "fas fa-layer-group",
      },
    },
  },
};

export class FileSystemManager {
  constructor() {
    this.CONFIG = {
      GRID_SIZE: 80,
      ROOT: "/home/guest",
      META_FILE: ".meta.json",
    };
    this.sessionKey = "guest";
    this.desktopUI = null;

    this.isElectron =
      typeof window !== "undefined" &&
      typeof window.electronAPI !== "undefined" &&
      !!window.electronAPI.electronFs;

    if (this.isElectron) {
      this.storage = new ElectronFSAdapter(this.CONFIG);
      this.noopBlobs();
    } else {
      this.storage = new StorageAdapter(this.CONFIG);
    }

    this.metadata = new MetadataManager(this.storage, this.CONFIG);
    this.paths = new PathResolver(this.CONFIG);

    this.blobs = new BlobStorage();
    this.trash = new TrashManager(this);
    this.mountManager = new MountManager();
    this.isoMounts = new Map();

    this.fsReady = this.storage.fsReady;
    this.resolveFs = this.storage.resolveFs;
  }

  noopBlobs() {
    const noop = {
      initBlobDB: () => Promise.resolve(),
      clearBlobStore: () => Promise.resolve(),
      putBlob: () => Promise.resolve(),
      getBlobByFullPath: () => Promise.resolve(null),
      deleteBlobByFullPath: () => Promise.resolve(),
      renameBlobByFullPath: () => Promise.resolve(),
    };
    this.blobs = noop;
  }

  uint8ToBase64(uint8) {
    const bytes = uint8 instanceof Uint8Array ? uint8 : new Uint8Array(uint8);
    const chunkSize = 0x8000;
    let binary = "";
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  base64ToUint8(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  setDesktopUI(desktopUI) {
    this.desktopUI = desktopUI;
  }

  isDesktopPath(path) {
    const desktopPath = this.paths.join(this.CONFIG.ROOT, "Desktop");
    const resolvedPath = this.paths.resolveUserPath(path);
    return (
      resolvedPath === desktopPath || resolvedPath.startsWith(desktopPath + "/")
    );
  }

  async notifyDesktopChange(path) {
    if (this.desktopUI && this.isDesktopPath(path)) {
      await this.desktopUI.loadDesktopItems();
    }
  }

  p(method, ...args) {
    return this.storage.p(method, ...args);
  }

  async safeWriteFile(path, content) {
    return this.storage.safeWriteFile(path, content);
  }

  pRead(method, ...args) {
    return this.storage.pRead(method, ...args);
  }

  pStat(path) {
    return this.storage.pStat(path);
  }

  async initFS(sessionKey = "guest") {
    this.sessionKey = sessionKey;
    this.CONFIG.ROOT = `/home/${sessionKey}`;
    this.mountManager.setRoot(this.CONFIG.ROOT);

    if (this.storage.fs) return this.fsReady;

    const attemptInit = async () => {
      try {
        await this.storage.initFS(sessionKey);
        if (this.isElectron && this.storage.homeDir) {
          try {
            this.mountManager.registerInternalPath(
              this.storage.homeDir,
              "Local Disk",
            );
          } catch (e) {
            // mount already registered, ignore
          }
        }
        if (!this.isElectron) {
          await this.blobs.initBlobDB();
        }
        await this.ensureDefaults();
        await Promise.allSettled([this.trash.init(), this.mountManager.init()]);
        this.restoreISOMounts();
      } catch (e) {
        console.error("FS initialization failed:", e);
        try {
          await this.storage.clearIndexedDB();
          setTimeout(attemptInit, 100);
        } catch (clearErr) {
          console.error("Failed to clear IndexedDB:", clearErr);
        }
      }
    };
    await attemptInit();
    return this.fsReady;
  }

  async setSession(username) {
    this.sessionKey = username;
    this.CONFIG.ROOT = `/home/${username}`;
    this.mountManager.setRoot(this.CONFIG.ROOT);
    if (this.storage.fs) {
      await this.ensureDefaults();
    } else {
      await this.initFS(username);
    }
    await this.fsReady;
    await this.migrateFromOldUuid(username);
    await this.migrateFromOldPath(username);
    if (this.desktopUI) {
      await this.desktopUI.loadDesktopItems();
    }
  }

  async migrateFromOldUuid(username) {
    const oldKey = os.storage.get(StorageKeys.userId);
    if (
      !oldKey ||
      oldKey === username ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-/.test(oldKey)
    )
      return;
    const oldRoot = `/ys/users/${oldKey}`;
    const newRoot = `/home/${username}`;
    if (oldRoot === newRoot) return;
    const oldExists = await this.exists(oldRoot).catch(() => false);
    if (!oldExists) return;
    const newExists = await this.exists(newRoot).catch(() => false);
    if (newExists) return;
    console.log(`Migrating user data from ${oldRoot} to ${newRoot}...`);
    await this.migrateUserDir(oldRoot, newRoot);
  }

  async migrateFromOldPath(username) {
    const oldRoot = `/ys/users/${username}`;
    const newRoot = `/home/${username}`;
    if (oldRoot === newRoot) return;
    const oldExists = await this.exists(oldRoot).catch(() => false);
    if (!oldExists) return;
    const newExists = await this.exists(newRoot).catch(() => false);
    if (newExists) return;
    console.log(`Migrating user data from ${oldRoot} to ${newRoot}...`);
    await this.migrateUserDir(oldRoot, newRoot);
  }

  async migrateUserDir(oldRoot, newRoot) {
    const walkCopy = async (dirPath) => {
      const entries = await this.pRead("readdir", dirPath).catch(() => []);
      const newDirPath = dirPath.replace(oldRoot, newRoot);
      await this.p("mkdir", newDirPath, { recursive: true }).catch(() => {});
      for (const entry of entries) {
        if (entry === this.CONFIG.META_FILE) continue;
        if (entry === ".trash") continue;
        const fullPath = this.paths.join(dirPath, entry);
        const stat = await this.pStat(fullPath).catch(() => null);
        if (!stat) continue;
        if (stat.isDirectory()) {
          await walkCopy(fullPath);
        } else {
          const newFullPath = fullPath.replace(oldRoot, newRoot);
          const content = await this.pRead("readFile", fullPath).catch(
            () => null,
          );
          if (content !== null) {
            await this.p("mkdir", this.paths.dirname(newFullPath), {
              recursive: true,
            }).catch(() => {});
            await this.p("writeFile", newFullPath, content);
          }
          const blob = await this.blobs
            .getBlobByFullPath(fullPath)
            .catch(() => null);
          if (blob) {
            await this.blobs.putBlob(newFullPath, blob);
            await this.blobs.deleteBlobByFullPath(fullPath).catch(() => {});
          }
        }
      }
    };

    await walkCopy(oldRoot);

    const oldMeta = await this.metadata
      .readMeta(this.paths.dirname(oldRoot))
      .catch(() => null);
    if (oldMeta) {
      const oldName = oldRoot.split("/").pop();
      const newName = newRoot.split("/").pop();
      if (oldMeta[oldName]) {
        const newMetaDir = this.paths.dirname(newRoot);
        await this.p("mkdir", newMetaDir, { recursive: true }).catch(() => {});
        await this.metadata.writeMeta(newMetaDir, newName, oldMeta[oldName]);
      }
    }

    await this.deleteDirectoryRecursive(oldRoot).catch(() => {});
    console.log(`Migration complete: ${oldRoot} -> ${newRoot}`);
  }

  async exportSnapshot() {
    await this.fsReady;

    const root = this.CONFIG.ROOT;
    const entries = [];

    const normalizeBytes = (data) => {
      if (!data) return new Uint8Array();
      if (typeof data === "string") {
        return new TextEncoder().encode(data);
      }
      if (data instanceof Uint8Array) return data;
      if (data.buffer && typeof data.byteLength === "number") {
        return new Uint8Array(
          data.buffer,
          data.byteOffset || 0,
          data.byteLength,
        );
      }
      if (data instanceof ArrayBuffer) return new Uint8Array(data);
      try {
        return new Uint8Array(data);
      } catch {
        return new Uint8Array();
      }
    };

    const walk = async (dirPath) => {
      entries.push({ type: "dir", path: dirPath });
      let names = [];
      try {
        names = await this.pRead("readdir", dirPath);
      } catch {
        return;
      }

      for (const name of names) {
        const fullPath = this.paths.join(dirPath, name);
        let stat;
        try {
          stat = await this.pStat(fullPath);
        } catch {
          continue;
        }
        if (stat.isDirectory()) {
          await walk(fullPath);
          continue;
        }

        if (!this.isElectron) {
          const blob = await this.blobs
            .getBlobByFullPath(fullPath)
            .catch(() => null);
          if (blob) {
            const bytes = new Uint8Array(await blob.arrayBuffer());
            entries.push({
              type: "file",
              path: fullPath,
              isBlob: true,
              mime: blob.type || "application/octet-stream",
              dataB64: this.uint8ToBase64(bytes),
            });
            continue;
          }
        }

        let data;
        try {
          data = await this.pRead("readFile", fullPath);
        } catch {
          data = null;
        }
        const bytes = normalizeBytes(data);
        entries.push({
          type: "file",
          path: fullPath,
          isBlob: false,
          dataB64: this.uint8ToBase64(bytes),
        });
      }
    };

    await walk(root);
    return { version: 1, root, entries, createdAt: Date.now() };
  }

  async importSnapshot(snapshot, { wipe = true } = {}) {
    await this.fsReady;
    if (
      !snapshot ||
      snapshot.version !== 1 ||
      !Array.isArray(snapshot.entries) ||
      typeof snapshot.root !== "string"
    ) {
      audioMixer().playCriticalWarning();
      throw new Error("Invalid snapshot format.");
    }
    if (snapshot.root !== this.CONFIG.ROOT) {
      audioMixer().playCriticalWarning();
      throw new Error(
        `Snapshot root mismatch. Expected ${this.CONFIG.ROOT}, got ${snapshot.root}.`,
      );
    }

    if (wipe) {
      if (!this.isElectron) {
        await this.blobs.clearBlobStore();
      }
      const rootStatOk = await this.exists(this.CONFIG.ROOT).catch(() => false);
      if (rootStatOk) {
        await this.deleteDirectoryRecursive(this.CONFIG.ROOT).catch(() => {});
      }
      await this.p("mkdir", this.CONFIG.ROOT, { recursive: true }).catch(
        () => {},
      );
    }

    const dirs = snapshot.entries.filter(
      (e) => e && e.type === "dir" && typeof e.path === "string",
    );
    const files = snapshot.entries.filter(
      (e) => e && e.type === "file" && typeof e.path === "string",
    );

    dirs.sort((a, b) => a.path.length - b.path.length);
    for (const d of dirs) {
      await this.p("mkdir", d.path, { recursive: true }).catch(() => {});
    }

    for (const f of files) {
      await this.p("mkdir", this.paths.dirname(f.path), {
        recursive: true,
      }).catch(() => {});
      const bytes = this.base64ToUint8(f.dataB64 || "");
      if (f.isBlob) {
        if (this.isElectron) {
          await this.safeWriteFile(f.path, bytes);
        } else {
          try {
            await this.safeWriteFile(f.path, new Uint8Array([0]));
            const mime =
              typeof f.mime === "string" && f.mime
                ? f.mime
                : "application/octet-stream";
            await this.blobs.putBlob(f.path, new Blob([bytes], { type: mime }));
          } catch (e) {
            console.warn(`Failed to import blob file ${f.path}:`, e);
            await this.safeWriteFile(f.path, bytes);
          }
        }
      } else {
        await this.safeWriteFile(f.path, bytes);
      }
    }

    await this.ensureDefaults().catch(() => {});
    await this.notifyDesktopChange(["Desktop"]).catch(() => {});
  }

  getMountsFolder() {
    const result = {};
    const mounts = this.mountManager.getMounts();
    for (const { label, mountPoint } of mounts) {
      const name = mountPoint.split("/").pop() || label;
      result[name] = {};
    }
    return result;
  }

  isMounted(fullPath) {
    return this.mountManager.isMountedPath(fullPath);
  }

  resolveMount(fullPath) {
    return this.mountManager.resolveMount(fullPath);
  }

  async mountISO(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);
    const ext = name.split(".").pop().toLowerCase();
    const isoExts = ["iso", "bin", "img", "nrg", "mdf", "cdi"];
    if (!isoExts.includes(ext))
      throw new Error(`Not a supported disc image: ${name}`);

    let buffer;
    const blob = await this.blobs.getBlobByFullPath(fullPath);
    if (blob) {
      buffer = await blob.arrayBuffer();
    } else {
      try {
        const raw = await this.pRead("readFile", fullPath);
        if (raw instanceof ArrayBuffer || raw instanceof Uint8Array) {
          buffer = raw instanceof Uint8Array ? raw.buffer : raw;
        } else if (typeof raw === "string") {
          if (raw.startsWith("data:")) {
            const resp = await fetch(raw);
            buffer = await resp.arrayBuffer();
          } else if (raw.startsWith("http")) {
            const resp = await fetch(raw);
            buffer = await resp.arrayBuffer();
          } else {
            buffer = new TextEncoder().encode(raw).buffer;
          }
        }
      } catch {
        const rawBytes = await this.pRead("readFile", fullPath);
        if (rawBytes instanceof Uint8Array) {
          buffer = rawBytes.buffer;
        } else {
          throw new Error(`Could not read ISO file: ${fullPath}`);
        }
      }
    }

    if (!buffer || buffer.byteLength < 32768) {
      throw new Error("Invalid or empty disc image");
    }

    const isoFS = new ISOFileSystem(buffer);

    let label =
      isoFS.volumeLabel ||
      name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_\-. ]/g, "_");
    if (!label) label = "Unknown Disc";

    if (this.isoMounts.has(label)) {
      let counter = 1;
      let deduped = `${label} (${counter})`;
      while (this.isoMounts.has(deduped)) {
        counter++;
        deduped = `${label} (${counter})`;
      }
      label = deduped;
    }

    const mountPoint = `ISOs/${label}`;
    this.isoMounts.set(label, {
      isoFS,
      label,
      mountPoint,
      name,
      sourcePath: [...path],
    });
    this.persistISOMounts();
    return mountPoint;
  }

  unmountISO(label) {
    const result = this.isoMounts.delete(label);
    if (result) this.persistISOMounts();
    return result;
  }

  getISOMounts() {
    return Array.from(this.isoMounts.values()).map(({ label, mountPoint }) => ({
      label,
      mountPoint,
      type: "iso",
    }));
  }

  isISOMounted(absolutePath) {
    const isoRoot = this.paths.join(this.CONFIG.ROOT, "ISOs");
    if (!absolutePath.startsWith(isoRoot + "/") && absolutePath !== isoRoot)
      return false;
    for (const [, mount] of this.isoMounts) {
      const fullMountPath = this.paths.join(this.CONFIG.ROOT, mount.mountPoint);
      if (
        absolutePath === fullMountPath ||
        absolutePath.startsWith(fullMountPath + "/")
      ) {
        return true;
      }
    }
    return false;
  }

  resolveISOMount(absolutePath) {
    const isoRoot = this.paths.join(this.CONFIG.ROOT, "ISOs");
    if (!absolutePath.startsWith(isoRoot + "/") && absolutePath !== isoRoot)
      return null;
    for (const [, mount] of this.isoMounts) {
      const fullMountPath = this.paths.join(this.CONFIG.ROOT, mount.mountPoint);
      if (absolutePath === fullMountPath) {
        return { isoFS: mount.isoFS, relativePath: "" };
      }
      if (absolutePath.startsWith(fullMountPath + "/")) {
        return {
          isoFS: mount.isoFS,
          relativePath: absolutePath.slice(fullMountPath.length + 1),
        };
      }
    }
    return null;
  }

  getISOListFolder() {
    const result = {};
    for (const [, mount] of this.isoMounts) {
      const name = mount.mountPoint.split("/").pop() || mount.label;
      result[name] = {};
    }
    return result;
  }

  getAllMounts() {
    return [...this.mountManager.getMounts(), ...this.getISOMounts()];
  }

  persistISOMounts() {
    const meta = [];
    for (const [, mount] of this.isoMounts) {
      meta.push({
        label: mount.label,
        mountPoint: mount.mountPoint,
        sourcePath: mount.sourcePath,
        name: mount.name,
      });
    }
    try {
      os.storage.set(StorageKeys.isoMounts, meta);
    } catch {}
  }

  restoreISOMounts() {
    try {
      const stored = os.storage.get(StorageKeys.isoMounts);
      if (Array.isArray(stored)) {
        for (const entry of stored) {
          if (!entry.label || !entry.sourcePath || !entry.name) continue;
          this.mountISO(entry.sourcePath, entry.name).catch(() => {
            this.isoMounts.delete(entry.label);
          });
        }
      }
    } catch {}
  }

  async ensureDefaults() {
    const defaultsCreatedKey =
      StorageKeys.defaultsCreatedPrefix + this.sessionKey;
    if (parseBool(os.storage.get(defaultsCreatedKey))) {
      const homeExists = await this.exists(this.CONFIG.ROOT);
      if (homeExists) {
        return;
      }
    }

    await this.createFromObject(defaultStorage, this.CONFIG.ROOT);
    await this.migrateDefaultWallpapers();
    os.storage.set(defaultsCreatedKey, "true");
  }

  async migrateDefaultWallpapers() {
    const migrationKey = StorageKeys.wallpaperMigratedPrefix + this.sessionKey;
    if (parseBool(os.storage.get(migrationKey))) {
      return;
    }

    const folderPath = ["Pictures", "Wallpapers"];
    const dir = this.paths.resolveUserPath(folderPath);

    for (const name of DEFAULT_WALLPAPER_FILES) {
      const fullPath = this.paths.join(dir, name);
      const exists = await this.exists(fullPath);
      if (!exists) continue;

      let current;
      try {
        current = await this.pRead("readFile", fullPath, "utf8");
      } catch {
        continue;
      }

      const oldRelative = `${WALLPAPER_STATIC_DIR}${name}`;
      if (current === oldRelative) {
        await this.p("writeFile", fullPath, defaultWallpaperUrl(name));
      }
    }
    os.storage.set(migrationKey, "true");
  }

  async createFromObject(obj, basePath) {
    for (const key in obj) {
      const value = obj[key];
      const fullPath = this.paths.join(basePath, key);
      if (value.type === "file") {
        const exists = await this.exists(fullPath);
        if (!exists) {
          await this.p("mkdir", this.paths.dirname(fullPath), {
            recursive: true,
          }).catch(() => {});
          let content = value.content ?? "";
          if (
            this.isElectron &&
            typeof content === "string" &&
            (content.startsWith("http://") || content.startsWith("https://"))
          ) {
            try {
              const resp = await fetch(content);
              const buf = await resp.arrayBuffer();
              content = new Uint8Array(buf);
            } catch (e) {
              console.warn(
                `Failed to download default file ${key} from ${content}:`,
                e,
              );
              content = "";
            }
          }
          await this.p("writeFile", fullPath, content);
          const size =
            typeof content === "string" ? content.length : content.byteLength;
          await this.metadata.writeMeta(this.paths.dirname(fullPath), key, {
            kind: value.kind,
            icon: value.icon,
            faIcon: value.faIcon,
            size,
          });
        }
      } else {
        const exists = await this.exists(fullPath);
        if (!exists) {
          await this.p("mkdir", fullPath, { recursive: true }).catch(() => {});
        }
        await this.createFromObject(value, fullPath);
      }
    }
  }

  join(...parts) {
    return this.paths.join(...parts);
  }

  dirname(path) {
    return this.paths.dirname(path);
  }

  basename(path) {
    return this.paths.basename(path);
  }

  async readMeta(dir) {
    return this.metadata.readMeta(dir);
  }

  async writeMeta(dir, name, data) {
    return this.metadata.writeMeta(dir, name, data);
  }

  async removeMeta(dir, name) {
    return this.metadata.removeMeta(dir, name);
  }

  normalizePath(path) {
    return this.paths.normalizePath(path);
  }

  resolvePath(input, currentPath = []) {
    return this.paths.resolvePath(input, currentPath);
  }

  inferKind(fileName) {
    return inferKind(fileName);
  }

  resolveUserPath(path = []) {
    return this.paths.resolveUserPath(path);
  }

  async ensureFolder(path) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const mountsRoot = this.paths.join(this.CONFIG.ROOT, "Mounts");
    if (dir.startsWith(mountsRoot + "/") || dir === mountsRoot) {
      return;
    }
    if (this.isMounted(dir)) {
      const resolved = this.resolveMount(dir);
      if (resolved && resolved.relativePath) {
        await this.mountManager.mkdir(resolved.mount, resolved.relativePath);
      }
      return;
    }
    const segments = dir.split("/").filter(Boolean);
    let current = "";
    for (const seg of segments) {
      current += "/" + seg;
      await this.p("mkdir", current, { recursive: true }).catch(() => {});
    }
  }

  async getFolder(path) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const mountsRoot = this.paths.join(this.CONFIG.ROOT, "Mounts");
    const isoRoot = this.paths.join(this.CONFIG.ROOT, "ISOs");

    if (this.isISOMounted(dir)) {
      const resolved = this.resolveISOMount(dir);
      if (resolved) {
        return resolved.isoFS.readdir(resolved.relativePath);
      }
    }

    if (dir === isoRoot) {
      return this.getISOListFolder();
    }

    if (this.isMounted(dir)) {
      const resolved = this.resolveMount(dir);
      if (resolved) {
        return await this.mountManager.readdir(
          resolved.mount,
          resolved.relativePath,
        );
      }
    }

    if (dir === mountsRoot) {
      return this.getMountsFolder();
    }

    const aliasedDir = aliasSystemDir(dir, this.CONFIG.ROOT);

    if (isSystemPath(aliasedDir, this.CONFIG.ROOT)) {
      return listSystemFolder(this, aliasedDir);
    }

    let entries;
    try {
      entries = await this.storage.readdir(dir);
    } catch {
      try {
        await this.ensureFolder(path);
        entries = await this.storage.readdir(dir);
      } catch (err) {
        console.warn(`Filesystem recovery failed for ${dir}:`, err);
        return {};
      }
    }

    const meta = await this.readMeta(dir);
    const result = {};

    const filtered = entries.filter(
      (n) =>
        n !== this.CONFIG.META_FILE &&
        !(n === ".trash" && dir === this.CONFIG.ROOT),
    );

    const statResults = await Promise.all(
      filtered.map(async (name) => {
        const full = this.paths.join(dir, name);
        try {
          const stat = await this.pStat(full);
          return { name, full, stat };
        } catch {
          return null;
        }
      }),
    );

    const files = [];

    for (const r of statResults) {
      if (!r) continue;
      if (r.stat.isDirectory()) {
        result[r.name] = {};
      } else {
        files.push(r);
      }
    }

    if (files.length > 0) {
      const fileResults = files.map(({ name, full, stat }) => {
        const kind = meta[name]?.kind ?? this.inferKind(name);
        const icon =
          resolveIconUrl(meta[name]?.icon) ?? "static/icons/explorerwin11.png";
        const faIcon = meta[name]?.faIcon ?? null;
        let fileSize = stat.size ?? meta[name]?.size ?? 0;
        return { name, full, kind, icon, faIcon, fileSize };
      });

      const zeroSizeFiles = fileResults.filter((f) => f.fileSize === 0);

      if (!this.isElectron && zeroSizeFiles.length > 0) {
        const blobSizes = await Promise.all(
          zeroSizeFiles.map(async (f) => {
            try {
              const blob = await this.blobs.getBlobByFullPath(f.full);
              return { name: f.name, size: blob?.size ?? 0 };
            } catch {
              return { name: f.name, size: 0 };
            }
          }),
        );

        const sizeMap = {};
        for (const s of blobSizes) {
          sizeMap[s.name] = s.size;
        }

        for (const f of fileResults) {
          if (f.fileSize === 0 && sizeMap[f.name]) {
            f.fileSize = sizeMap[f.name];
          }
        }
      }

      for (const f of fileResults) {
        result[f.name] = {
          type: "file",
          kind: f.kind,
          icon: f.icon,
          faIcon: f.faIcon,
          content: "",
          size: f.fileSize,
        };
      }
    }

    withRootSystemEntry(dir, this.CONFIG.ROOT, result);
    return result;
  }

  async readTextFile(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);
    if (isSystemPath(fullPath, this.CONFIG.ROOT)) {
      const relPath = toSystemRelPath(fullPath, this.CONFIG.ROOT);
      if (relPath && !(await this.exists(fullPath))) {
        return await fetchSystemFileContent(relPath);
      }
    }
    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        return await this.mountManager.readFile(
          resolved.mount,
          resolved.relativePath,
        );
      }
    }
    try {
      return await this.pRead("readFile", fullPath, "utf8");
    } catch {
      return null;
    }
  }

  async getUniqueFileName(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const dotIndex = name.lastIndexOf(".");
    const hasExt = dotIndex > 0;
    const base = hasExt ? name.slice(0, dotIndex) : name;
    const ext = hasExt ? name.slice(dotIndex) : "";
    let candidate = name;
    let counter = 1;
    while (await this.exists(this.paths.join(dir, candidate))) {
      candidate = `${base} (${counter})${ext}`;
      counter++;
    }
    return candidate;
  }

  async createFile(
    path,
    name,
    content = "",
    kind = null,
    icon = null,
    faIcon = null,
  ) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const filePath = this.paths.join(dir, name);
    if (this.isMounted(filePath)) {
      const resolved = this.resolveMount(filePath);
      if (resolved) {
        await this.mountManager.writeFile(
          resolved.mount,
          resolved.relativePath,
          content,
        );
        return name;
      }
    }
    requireLibraryEntry(this.paths.join(dir, name), this.CONFIG.ROOT);
    const uniqueName = await this.getUniqueFileName(path, name);
    const filePath2 = this.paths.join(dir, uniqueName);
    const fileKind = kind || this.inferKind(uniqueName);
    const fileIcon =
      icon ||
      (fileKind === FileKind.TEXT
        ? "static/icons/notepad.webp"
        : "static/icons/explorerwin11.png");
    await this.p("mkdir", dir, { recursive: true }).catch(() => {});
    if (isBlobLike(content)) {
      const typedBlob = content.type
        ? content
        : new Blob([content], { type: mimeFromName(uniqueName) });
      if (this.isElectron) {
        const bytes = new Uint8Array(await typedBlob.arrayBuffer());
        await this.p("writeFile", filePath2, bytes);
        await this.metadata.writeMeta(dir, uniqueName, {
          kind: fileKind,
          icon: fileIcon,
          faIcon,
          size: typedBlob.size,
        });
      } else {
        await this.p("writeFile", filePath2, "");
        await this.metadata.writeMeta(dir, uniqueName, {
          kind: fileKind,
          icon: fileIcon,
          faIcon,
          size: typedBlob.size,
        });
        await this.blobs.putBlob(filePath2, typedBlob);
      }
    } else {
      await this.p("writeFile", filePath2, content);
      await this.metadata.writeMeta(dir, uniqueName, {
        kind: fileKind,
        icon: fileIcon,
        faIcon,
        size: content.length,
      });
    }
    await this.notifyDesktopChange(path);
    if (isSystemPath(filePath2, this.CONFIG.ROOT)) {
      await syncSystemOverrideAfterWrite(this, filePath2);
    }
    return uniqueName;
  }

  async createFolder(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);
    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        await this.mountManager.mkdir(resolved.mount, resolved.relativePath);
        return name;
      }
    }
    const uniqueName = await this.getUniqueFileName(path, name);
    const target = this.paths.join(dir, uniqueName);
    if (isSystemPath(target, this.CONFIG.ROOT)) {
      throw new Error("Cannot create folders inside System libraries");
    }
    await this.p("mkdir", target, { recursive: true });
    await this.notifyDesktopChange(path);
    return uniqueName;
  }

  async deleteItem(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const target = this.paths.join(dir, name);
    if (this.isMounted(target)) {
      const resolved = this.resolveMount(target);
      if (resolved) {
        const isFile = await this.mountManager.isFile(
          resolved.mount,
          resolved.relativePath,
        );
        if (isFile) {
          await this.mountManager.deleteFile(
            resolved.mount,
            resolved.relativePath,
          );
        } else {
          await this.mountManager.deleteDirectory(
            resolved.mount,
            resolved.relativePath,
          );
        }
        return;
      }
    }
    if (isSystemPath(target, this.CONFIG.ROOT)) {
      const removedOverride = await removeSystemOverride(this, target);
      if (!removedOverride) {
        throw new Error("Protected system library file");
      }
      await this.notifyDesktopChange(path);
      return;
    }
    const stat = await this.pStat(target);
    if (stat.isDirectory()) {
      await this.deleteDirectoryRecursive(target);
    } else {
      await this.p("unlink", target);
      await this.metadata.removeMeta(dir, name);
      if (!this.isElectron) {
        await this.blobs.deleteBlobByFullPath(this.paths.join(dir, name));
      }
    }
    await this.notifyDesktopChange(path);
  }

  async deleteDirectoryRecursive(dirPath) {
    const entries = await this.pRead("readdir", dirPath);
    for (const entry of entries) {
      const fullPath = this.paths.join(dirPath, entry);
      const stat = await this.pStat(fullPath);
      if (stat.isDirectory()) {
        await this.deleteDirectoryRecursive(fullPath);
      } else {
        await this.p("unlink", fullPath);
        if (!this.isElectron) {
          await this.blobs.deleteBlobByFullPath(fullPath);
        }
      }
    }
    await this.p("rmdir", dirPath);
  }

  async renameItem(path, oldName, newName, skipNotify = false) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const oldPath = this.paths.join(dir, oldName);
    const newPath = this.paths.join(dir, newName);

    if (
      isSystemPath(oldPath, this.CONFIG.ROOT) ||
      isSystemPath(newPath, this.CONFIG.ROOT)
    ) {
      throw new Error("Cannot rename system library files");
    }

    if (this.isMounted(oldPath) || this.isMounted(newPath)) {
      const oldResolved = this.resolveMount(oldPath);
      const newResolved = this.resolveMount(newPath);
      if (oldResolved && newResolved) {
        await this.mountManager.rename(
          oldResolved.mount,
          oldResolved.relativePath,
          newResolved.relativePath,
        );
        return;
      }
    }

    if (oldName !== newName && (await this.exists(newPath))) {
      throw new Error(`A file or folder named "${newName}" already exists.`);
    }

    await this.p("rename", oldPath, newPath);

    const release = await this.metadata.acquireMeta(dir);
    try {
      const meta = await this.readMeta(dir);
      if (meta[oldName]) {
        meta[newName] = meta[oldName];
        delete meta[oldName];
        await this.p(
          "writeFile",
          this.paths.join(dir, this.CONFIG.META_FILE),
          JSON.stringify(meta),
        );
      }
    } finally {
      release();
    }

    if (!this.isElectron) {
      await this.blobs.renameBlobByFullPath(oldPath, newPath);
    }
    if (!skipNotify) await this.notifyDesktopChange(path);
  }

  async updateFile(path, name, content, meta = {}) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const filePath = this.paths.join(dir, name);
    if (this.isMounted(filePath)) {
      const resolved = this.resolveMount(filePath);
      if (resolved) {
        await this.mountManager.writeFile(
          resolved.mount,
          resolved.relativePath,
          content,
        );
        return;
      }
    }
    const exists = await this.exists(filePath);
    if (!exists) {
      const kind = this.inferKind(name);
      const icon =
        kind === FileKind.TEXT
          ? "static/icons/notepad.webp"
          : "static/icons/explorerwin11.png";
      await this.createFile(path, name, content, kind, icon);
    } else if (isBlobLike(content)) {
      const typedBlob = content.type
        ? content
        : new Blob([content], { type: mimeFromName(name) });
      if (this.isElectron) {
        const bytes = new Uint8Array(await typedBlob.arrayBuffer());
        await this.p("writeFile", filePath, bytes);
      } else {
        await this.p("writeFile", filePath, "");
        await this.blobs.putBlob(filePath, typedBlob);
      }
      await this.metadata.writeMeta(dir, name, { size: typedBlob.size });
      await this.notifyDesktopChange(path);
      if (isSystemPath(filePath, this.CONFIG.ROOT)) {
        await syncSystemOverrideAfterWrite(this, filePath);
      }
    } else {
      await this.p("writeFile", filePath, content);
      await this.metadata.writeMeta(dir, name, { size: content.length });
      await this.notifyDesktopChange(path);
      if (isSystemPath(filePath, this.CONFIG.ROOT)) {
        await syncSystemOverrideAfterWrite(this, filePath);
      }
    }
  }

  mimeFromName(name) {
    return mimeFromName(name);
  }

  isBinaryName(name) {
    return isBinaryName(name);
  }

  async getFileContent(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);

    if (this.isISOMounted(fullPath)) {
      const resolved = this.resolveISOMount(fullPath);
      if (resolved) {
        const buf = resolved.isoFS.readFile(resolved.relativePath);
        if (buf) {
          const mime = mimeFromName(name);
          return new Blob([buf], { type: mime });
        }
        return null;
      }
    }

    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        const blob = await this.mountManager.readFileBinary(
          resolved.mount,
          resolved.relativePath,
        );
        if (blob && blob.type && blob.type !== "application/octet-stream") {
          return blob;
        }
        const text = await this.mountManager.readFile(
          resolved.mount,
          resolved.relativePath,
        );
        return text;
      }
    }

    if (isSystemPath(fullPath, this.CONFIG.ROOT)) {
      const relPath = toSystemRelPath(fullPath, this.CONFIG.ROOT);
      if (relPath && !(await this.exists(fullPath))) {
        return await fetchSystemFileContent(relPath);
      }
    }

    if (!this.isElectron) {
      const blob = await this.blobs.getBlobByFullPath(fullPath);
      if (blob) {
        return blob.type
          ? blob
          : new Blob([blob], { type: mimeFromName(name) });
      }
    }

    try {
      if (this.isElectron) {
        const text = await this.pRead("readFile", fullPath, "utf8");
        if (text) {
          if (
            text.startsWith("data:") ||
            text.startsWith("http") ||
            text.startsWith("/")
          ) {
            return resolveIconUrl(text);
          }
          if (!this.isBinaryName(name)) {
            return text;
          }
        }
        const raw = await this.pRead("readFile", fullPath);
        if (raw) return new Blob([raw], { type: mimeFromName(name) });
        return null;
      }
      const text = await this.pRead("readFile", fullPath, "utf8");

      if (!text) {
        return "";
      }
      if (
        typeof text === "string" &&
        this.isBinaryName(name) &&
        !text.startsWith("data:") &&
        !text.startsWith("http") &&
        !text.startsWith("/")
      ) {
        return null;
      }
      if (
        text.startsWith("data:") ||
        text.startsWith("http") ||
        text.startsWith("/")
      ) {
        return resolveIconUrl(text);
      }
      return text;
    } catch (e) {
      const entries = await this.pRead("readdir", dir).catch(() => []);
      return "";
    }
  }

  async getFileKind(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);
    if (this.isMounted(fullPath)) {
      return this.inferKind(name);
    }
    const meta = await this.readMeta(dir);
    return meta[name]?.kind ?? null;
  }

  async getFileIcon(path, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);
    if (this.isMounted(fullPath)) {
      return "static/icons/explorerwin11.png";
    }
    const meta = await this.readMeta(dir);
    return meta[name]?.icon ?? null;
  }

  async getFileFaIcon(path, name) {
    await this.fsReady;
    const meta = await this.readMeta(this.paths.resolveUserPath(path));
    return meta[name]?.faIcon ?? null;
  }

  async isFile(path, name) {
    const dir = this.paths.resolveUserPath(path);
    const fullPath = this.paths.join(dir, name);
    if (this.isISOMounted(fullPath)) {
      const resolved = this.resolveISOMount(fullPath);
      if (resolved && resolved.isoFS.readFile(resolved.relativePath) !== null) {
        return true;
      }
      return false;
    }
    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        return await this.mountManager.isFile(
          resolved.mount,
          resolved.relativePath,
        );
      }
    }
    try {
      const stat = await this.storage.statAsync(fullPath);
      if (stat.isFile()) return true;
    } catch {}

    const folder = await this.getFolder(path);
    const item = folder[name];
    return item && item.type === "file";
  }

  async updateMetadataFromStats(dirPath) {
    await this.fsReady;
    const walkAndUpdate = async (path) => {
      try {
        const entries = await this.pRead("readdir", path);
        for (const name of entries) {
          if (name === this.CONFIG.META_FILE) continue;
          if (name === ".git") continue;
          const fullPath = this.paths.join(path, name);
          try {
            const stat = await this.pStat(fullPath);
            if (stat.isFile()) {
              const dir = this.paths.dirname(fullPath);
              const fileName = this.paths.basename(fullPath);
              const currentMeta = await this.readMeta(dir);
              let fileSize = stat.size;

              if (fileSize === 0) {
                try {
                  const content = await this.pRead("readFile", fullPath);
                  fileSize =
                    content instanceof Uint8Array
                      ? content.length
                      : typeof content === "string"
                        ? content.length
                        : 0;
                } catch (readErr) {
                  console.warn(
                    `Failed to read ${fullPath} for size:`,
                    readErr.message,
                  );
                }
              }

              if (
                !currentMeta[fileName] ||
                currentMeta[fileName].size !== fileSize
              ) {
                await this.writeMeta(dir, fileName, {
                  kind: currentMeta[fileName]?.kind || this.inferKind(fileName),
                  icon: currentMeta[fileName]?.icon,
                  faIcon: currentMeta[fileName]?.faIcon,
                  size: fileSize,
                });
              }
            } else if (stat.isDirectory()) {
              await walkAndUpdate(fullPath);
            }
          } catch (statErr) {
            try {
              const entries = await this.pRead("readdir", fullPath);
              if (Array.isArray(entries)) {
                await walkAndUpdate(fullPath);
              }
            } catch {
              console.warn(
                `Skipping ${fullPath} due to stat error:`,
                statErr.message,
              );
            }
          }
        }
      } catch (e) {
        console.warn(`Failed to update metadata for ${path}:`, e);
      }
    };
    await walkAndUpdate(dirPath);
  }

  async writeFile(filePath, content) {
    await this.storage.writeFile(filePath, content);
  }

  async readFile(filePath) {
    return await this.storage.readFile(filePath);
  }

  async exists(path) {
    if (this.isMounted(path)) {
      const resolved = this.resolveMount(path);
      if (resolved) {
        return await this.mountManager.exists(
          resolved.mount,
          resolved.relativePath,
        );
      }
    }
    return this.storage.exists(path);
  }

  async writeBinaryFile(folderPath, name, blob, kind = null, icon = null) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(folderPath);
    const fullPath = this.paths.join(dir, name);
    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        await this.mountManager.writeFile(
          resolved.mount,
          resolved.relativePath,
          blob,
        );
        return name;
      }
    }
    if (isSystemPath(fullPath, this.CONFIG.ROOT)) {
      throw new Error("Cannot write binary files inside System libraries");
    }
    const uniqueName = await this.getUniqueFileName(folderPath, name);
    const fullPath2 = this.paths.join(dir, uniqueName);
    const fileKind = kind || this.inferKind(name);

    const iconMap = {
      [FileKind.IMAGE]: "@content",
      [FileKind.VIDEO]: "fas fa-camera",
      [FileKind.AUDIO]: "/static/icons/spot.webp",
      [FileKind.TEXT]: "static/icons/notepad.webp",
    };
    const fileIcon =
      icon || iconMap[fileKind] || "static/icons/explorerwin11.png";
    const fileSize = isBlobLike(blob) ? blob.size : 0;

    await this.p("mkdir", dir, { recursive: true }).catch(() => {});
    const typedBlob =
      isBlobLike(blob) && !blob.type
        ? new Blob([blob], { type: mimeFromName(name) })
        : blob;
    if (this.isElectron) {
      const bytes = new Uint8Array(await typedBlob.arrayBuffer());
      await this.p("writeFile", fullPath2, bytes);
    } else {
      await this.p("writeFile", fullPath2, "");
      await this.blobs.putBlob(fullPath2, typedBlob);
    }
    await this.metadata.writeMeta(dir, uniqueName, {
      kind: fileKind,
      icon: fileIcon,
      size: fileSize,
    });
    await this.notifyDesktopChange(folderPath);
    return uniqueName;
  }

  async readBinaryFile(folderPath, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(folderPath);
    const fullPath = this.paths.join(dir, name);
    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        return await this.mountManager.readFileBinary(
          resolved.mount,
          resolved.relativePath,
        );
      }
    }
    if (this.isElectron) {
      const data = await this.pRead("readFile", fullPath);
      if (!data) return null;
      return new Blob([data], { type: mimeFromName(name) });
    }
    const blob = await this.blobs.getBlobByFullPath(fullPath);
    if (!blob) {
      return null;
    }
    return blob.type ? blob : new Blob([blob], { type: mimeFromName(name) });
  }

  async deleteBinaryFile(folderPath, name) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(folderPath);
    const fullPath = this.paths.join(dir, name);
    if (this.isMounted(fullPath)) {
      const resolved = this.resolveMount(fullPath);
      if (resolved) {
        await this.mountManager.deleteFile(
          resolved.mount,
          resolved.relativePath,
        );
        return;
      }
    }
    await this.p("unlink", fullPath).catch(() => {});
    await this.metadata.removeMeta(dir, name);
    if (!this.isElectron) {
      await this.blobs.deleteBlobByFullPath(fullPath);
    }
    await this.notifyDesktopChange(folderPath);
  }

  async renameBinaryFile(folderPath, oldName, newName) {
    await this.fsReady;
    const dir = this.paths.resolveUserPath(folderPath);
    const oldPath = this.paths.join(dir, oldName);
    const newPath = this.paths.join(dir, newName);

    if (
      isSystemPath(oldPath, this.CONFIG.ROOT) ||
      isSystemPath(newPath, this.CONFIG.ROOT)
    ) {
      throw new Error("Cannot rename system library files");
    }

    if (this.isMounted(oldPath)) {
      const oldResolved = this.resolveMount(oldPath);
      const newResolved = this.resolveMount(newPath);
      if (oldResolved && newResolved) {
        await this.mountManager.rename(
          oldResolved.mount,
          oldResolved.relativePath,
          newResolved.relativePath,
        );
        return;
      }
    }

    if (oldName !== newName && (await this.exists(newPath))) {
      throw new Error(`A file named "${newName}" already exists.`);
    }

    await this.p("rename", oldPath, newPath);

    const release = await this.metadata.acquireMeta(dir);
    try {
      const meta = await this.readMeta(dir);
      if (meta[oldName]) {
        meta[newName] = meta[oldName];
        delete meta[oldName];
        await this.p(
          "writeFile",
          this.paths.join(dir, this.CONFIG.META_FILE),
          JSON.stringify(meta),
        );
      }
    } finally {
      release();
    }

    if (!this.isElectron) {
      await this.blobs.renameBlobByFullPath(oldPath, newPath);
    }
    await this.notifyDesktopChange(folderPath);
  }
}
