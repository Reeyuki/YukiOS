import { os, StorageKeys } from "../framework.js";
import {
  AUDIO_EXTS,
  IMAGE_EXTS,
  VIDEO_EXTS,
  getExt,
} from "../shared/fileKindDetector.js";
import { DEV_SEED_TRACKS, isDevSeedRequested } from "./mediaPlayerDevSeed.js";

const MAX_LIBRARY = 4000;

const DEFAULT_SETTINGS = {
  view: "library",
  category: "music",
  playlistId: null,
  repeat: "off",
  shuffle: false,
  volume: 0.8,
  muted: false,
  listPaneOpen: true,
  lastPath: "",
  sortKey: "title",
  sortDir: 1,
  ripFormat: "MP3",
  ripQuality: "High",
  syncDevice: "Portable device",
  libraryView: "details",
};

export function mediaKindFromName(name) {
  const ext = getExt(name || "");
  if (AUDIO_EXTS.includes(ext)) return "audio";
  if (VIDEO_EXTS.includes(ext)) return "video";
  if (IMAGE_EXTS.includes(ext)) return "image";
  return null;
}

export function isMediaName(name) {
  return mediaKindFromName(name) !== null;
}

export function splitFilePath(fullPath) {
  const parts = String(fullPath || "")
    .split("/")
    .filter(Boolean);
  const name = parts.pop() || "";
  return { dir: parts.join("/"), name };
}

export function joinPath(dir, name) {
  return dir ? `${dir}/${name}` : name;
}

export function trackKey(dir, name) {
  return `fs:${joinPath(dir, name)}`;
}

export function parseTrackName(name) {
  const base = String(name || "")
    .replace(/\.[^.]+$/, "")
    .replace(/_/g, " ")
    .trim();
  let trackNumber = null;
  let rest = base;
  const numbered = base.match(/^(\d{1,3})\s*(?:[-.])\s+(.+)$/);
  if (numbered) {
    trackNumber = Number(numbered[1]);
    rest = numbered[2].trim();
  }
  const dashed = rest.match(/^(.+?)\s+-\s+(.+)$/);
  if (dashed) {
    return {
      artist: dashed[1].trim(),
      title: dashed[2].trim(),
      trackNumber,
    };
  }
  return { artist: "", title: rest || name, trackNumber };
}

export function createFileTrack(dir, name, extra = {}) {
  const meta = parseTrackName(name);
  return {
    id: trackKey(dir, name),
    dir,
    name,
    kind: mediaKindFromName(name) || "audio",
    title: meta.title,
    artist: meta.artist,
    album: "",
    genre: "",
    duration: 0,
    size: 0,
    addedAt: Date.now(),
    rating: 0,
    trackNumber: meta.trackNumber ?? null,
    year: "",
    composer: "",
    contributingArtist: meta.artist,
    ...extra,
  };
}

let externalCounter = 0;

export function createExternalTrack(file) {
  externalCounter += 1;
  const meta = parseTrackName(file.name);
  const kind =
    mediaKindFromName(file.name) ||
    (file.type.startsWith("video")
      ? "video"
      : file.type.startsWith("image")
        ? "image"
        : "audio");
  return {
    id: `external:${Date.now()}:${externalCounter}`,
    dir: "",
    name: file.name,
    kind,
    title: meta.title,
    artist: meta.artist,
    album: "",
    genre: "",
    duration: 0,
    size: file.size || 0,
    addedAt: Date.now(),
    file,
    ephemeral: true,
    rating: 0,
    trackNumber: meta.trackNumber ?? null,
    year: "",
    composer: "",
    contributingArtist: meta.artist,
  };
}

export function groupTracks(tracks, key) {
  const groups = new Map();
  for (const track of tracks) {
    const value = String(track[key] || "").trim() || "Unknown";
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(track);
  }
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

export function groupAlbums(tracks) {
  const groups = new Map();
  for (const track of tracks) {
    const artist = String(track.artist || "").trim() || "Unknown";
    const album = String(track.album || "").trim() || "Unknown";
    const key = `${artist}\u0000${album}`;
    if (!groups.has(key)) {
      groups.set(key, {
        album,
        artist,
        genre: String(track.genre || "").trim() || "",
        year:
          track.year === undefined || track.year === null
            ? ""
            : String(track.year),
        tracks: [],
      });
    }
    const group = groups.get(key);
    group.tracks.push(track);
    if (!group.genre) group.genre = String(track.genre || "").trim() || "";
    if (!group.year && track.year !== undefined && track.year !== null) {
      group.year = String(track.year);
    }
  }
  return [...groups.values()].sort((a, b) => {
    const artistCompare = a.artist.localeCompare(b.artist);
    if (artistCompare !== 0) return artistCompare;
    return a.album.localeCompare(b.album);
  });
}

export class MediaPlayerStore {
  constructor() {
    this.library = [];
    this.playlists = [];
    this.nowPlaying = [];
    this.burnList = [];
    this.syncList = [];
    this.settings = { ...DEFAULT_SETTINGS };
    this.load();
  }

  load() {
    const library = os.storage.get(StorageKeys.mediaPlayerLibrary);
    if (Array.isArray(library)) {
      this.library = library
        .filter((track) => track && track.id && track.name)
        .map((track) => {
          const next = { ...track, ephemeral: false };
          if (next.rating === undefined) next.rating = 0;
          if (next.trackNumber === undefined)
            next.trackNumber = parseTrackName(next.name).trackNumber ?? null;
          if (next.year === undefined) next.year = "";
          if (next.composer === undefined) next.composer = "";
          if (next.contributingArtist === undefined)
            next.contributingArtist = next.artist || "";
          return next;
        });
    }

    if (
      isDevSeedRequested() &&
      !this.library.some((track) => track.id.startsWith("seed:"))
    ) {
      for (const track of DEV_SEED_TRACKS) {
        this.library.push({ ...track });
      }
    }

    const playlists = os.storage.get(StorageKeys.mediaPlayerPlaylists);
    if (Array.isArray(playlists)) {
      this.playlists = playlists
        .filter((playlist) => playlist && playlist.id)
        .map((playlist, index) => ({
          id: playlist.id,
          name: playlist.name || `Playlist ${index + 1}`,
          items: Array.isArray(playlist.items) ? playlist.items : [],
        }));
    }

    const queues = os.storage.get(StorageKeys.mediaPlayerQueues) || {};
    this.nowPlaying = Array.isArray(queues.nowPlaying) ? queues.nowPlaying : [];
    this.burnList = Array.isArray(queues.burnList) ? queues.burnList : [];
    this.syncList = Array.isArray(queues.syncList) ? queues.syncList : [];

    const settings = os.storage.get(StorageKeys.mediaPlayerSettings);
    if (settings && typeof settings === "object") {
      this.settings = { ...DEFAULT_SETTINGS, ...settings };
    }

    this.sanitize();
  }

  sanitize() {
    const ids = new Set(this.library.map((track) => track.id));
    this.nowPlaying = this.nowPlaying.filter((id) => ids.has(id));
    this.burnList = this.burnList.filter((id) => ids.has(id));
    this.syncList = this.syncList.filter((id) => ids.has(id));
    this.playlists = this.playlists.map((playlist) => ({
      ...playlist,
      items: playlist.items.filter((id) => ids.has(id)),
    }));
  }

  saveLibrary() {
    os.storage.set(
      StorageKeys.mediaPlayerLibrary,
      this.library.filter((track) => !track.ephemeral),
    );
  }

  savePlaylists() {
    os.storage.set(StorageKeys.mediaPlayerPlaylists, this.playlists);
  }

  saveQueues() {
    os.storage.set(StorageKeys.mediaPlayerQueues, {
      nowPlaying: this.nowPlaying,
      burnList: this.burnList,
      syncList: this.syncList,
    });
  }

  saveSettings() {
    os.storage.set(StorageKeys.mediaPlayerSettings, this.settings);
  }

  upsertLibraryTracks(tracks) {
    let added = 0;
    let updated = 0;
    for (const track of tracks) {
      const index = this.library.findIndex((item) => item.id === track.id);
      if (index >= 0) {
        const existing = this.library[index];
        this.library[index] = {
          ...existing,
          ...track,
          addedAt: existing.addedAt || track.addedAt,
          duration: existing.duration || track.duration,
        };
        updated += 1;
      } else {
        this.library.push(track);
        added += 1;
      }
    }
    if (this.library.length > MAX_LIBRARY) {
      this.library = this.library.slice(-MAX_LIBRARY);
    }
    if (added || updated) this.saveLibrary();
    return { added, updated };
  }

  getTrack(id) {
    return this.library.find((track) => track.id === id) || null;
  }

  updateTrack(id, patch) {
    const track = this.getTrack(id);
    if (!track) return null;
    Object.assign(track, patch);
    if (!track.ephemeral) this.saveLibrary();
    return track;
  }

  setTrackRating(id, value) {
    const rating = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
    return this.updateTrack(id, { rating });
  }

  removeLibraryTracks(ids) {
    const removed = new Set(ids);
    this.library = this.library.filter((track) => !removed.has(track.id));
    this.nowPlaying = this.nowPlaying.filter((id) => !removed.has(id));
    this.burnList = this.burnList.filter((id) => !removed.has(id));
    this.syncList = this.syncList.filter((id) => !removed.has(id));
    this.playlists = this.playlists.map((playlist) => ({
      ...playlist,
      items: playlist.items.filter((id) => !removed.has(id)),
    }));
    this.saveLibrary();
    this.saveQueues();
    this.savePlaylists();
  }

  getPlaylist(id) {
    return this.playlists.find((playlist) => playlist.id === id) || null;
  }

  createPlaylist(name) {
    const playlist = {
      id: `playlist:${Date.now()}:${this.playlists.length}`,
      name: String(name || "").trim() || "New playlist",
      items: [],
    };
    this.playlists.push(playlist);
    this.savePlaylists();
    return playlist;
  }

  renamePlaylist(id, name) {
    const playlist = this.getPlaylist(id);
    if (!playlist) return null;
    playlist.name = String(name || "").trim() || playlist.name;
    this.savePlaylists();
    return playlist;
  }

  deletePlaylist(id) {
    this.playlists = this.playlists.filter((playlist) => playlist.id !== id);
    this.savePlaylists();
  }

  addTracksToPlaylist(id, trackIds) {
    const playlist = this.getPlaylist(id);
    if (!playlist) return 0;
    const existing = new Set(playlist.items);
    let added = 0;
    for (const trackId of trackIds) {
      if (existing.has(trackId)) continue;
      playlist.items.push(trackId);
      existing.add(trackId);
      added += 1;
    }
    if (added) this.savePlaylists();
    return added;
  }

  removePlaylistTrack(id, trackId) {
    const playlist = this.getPlaylist(id);
    if (!playlist) return;
    playlist.items = playlist.items.filter((item) => item !== trackId);
    this.savePlaylists();
  }

  movePlaylistItem(id, from, to) {
    const playlist = this.getPlaylist(id);
    if (!playlist) return;
    if (from < 0 || to < 0 || from >= playlist.items.length) return;
    const [item] = playlist.items.splice(from, 1);
    playlist.items.splice(to, 0, item);
    this.savePlaylists();
  }

  getQueueIds() {
    return this.nowPlaying;
  }

  setQueueIds(ids) {
    this.nowPlaying = [...new Set(ids)];
    this.saveQueues();
  }

  getBurnList() {
    return this.burnList;
  }

  setBurnList(ids) {
    this.burnList = [...new Set(ids)];
    this.saveQueues();
  }

  getSyncList() {
    return this.syncList;
  }

  setSyncList(ids) {
    this.syncList = [...new Set(ids)];
    this.saveQueues();
  }
}
