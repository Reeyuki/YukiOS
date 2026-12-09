// Share a desktop: encode the visual setup in a URL hash and apply it on the receiving side.
// Only appearance keys are shared. Never accounts, files, history or anything personal.
import { StorageKeys } from "../StorageKeys.js";

export const SHARE_PREFIX = "#share=";
const MAX_VALUE_LEN = 500;
const MAX_HASH_LEN = 4000;

// label shown in the UI -> storage key names (in StorageKeys)
export const SHAREABLE = [
  { label: "Theme", keys: ["theme"] },
  {
    label: "Wallpaper",
    keys: ["wallpaperKey", "wallpaperType", "wallpaperIndexKey"],
  },
  {
    label: "Cursor",
    keys: ["cursorKey", "cursorSizeKey", "cursorEffectEnabled"],
  },
  { label: "Font", keys: ["fontFamily"] },
  { label: "Icon pack", keys: ["iconPack"] },
  { label: "Taskbar and dock", keys: ["taskbarPosition", "dockPosition"] },
  { label: "Transparency", keys: ["transparencyBlur"] },
];

const ALLOWED = new Set(
  SHAREABLE.flatMap((g) => g.keys.map((k) => StorageKeys[k]).filter(Boolean)),
);

function toB64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function isLocalOnly(v) {
  return /^(data:|blob:|file:)/i.test(v) || v.length > MAX_VALUE_LEN;
}

function customThemeValues() {
  try {
    const list = JSON.parse(
      localStorage.getItem(StorageKeys.customThemes) || "[]",
    );
    return new Set((Array.isArray(list) ? list : []).map((t) => t && t.value));
  } catch {
    return new Set();
  }
}

// Returns { data, included: [labels], skipped: [labels with reason] }
export function collectShareData() {
  const data = {};
  const included = [];
  const skipped = [];
  const custom = customThemeValues();
  for (const group of SHAREABLE) {
    const part = {};
    let blocked = "";
    for (const name of group.keys) {
      const key = StorageKeys[name];
      if (!key) continue;
      const v = localStorage.getItem(key);
      if (v == null) continue;
      if (typeof v !== "string") continue;
      if (isLocalOnly(v)) {
        blocked = "uploaded or too large to share";
        break;
      }
      if (name === "theme" && custom.has(v)) {
        blocked = "custom themes can't be shared yet";
        break;
      }
      part[key] = v;
    }
    if (blocked) skipped.push(`${group.label} (${blocked})`);
    else if (Object.keys(part).length) {
      Object.assign(data, part);
      included.push(group.label);
    }
  }
  return { data, included, skipped };
}

export function buildShareUrl() {
  const { data, included, skipped } = collectShareData();
  const url = new URL(window.location.href);
  url.search = "";
  url.hash =
    SHARE_PREFIX.slice(1) + toB64Url(JSON.stringify({ v: 1, d: data }));
  return { url: url.href, included, skipped };
}

// Returns a validated { key: value } object, or null if the hash is not a valid share link.
export function parseShareHash(hash) {
  if (!hash || !hash.startsWith(SHARE_PREFIX) || hash.length > MAX_HASH_LEN)
    return null;
  try {
    const obj = JSON.parse(fromB64Url(hash.slice(SHARE_PREFIX.length)));
    if (!obj || obj.v !== 1 || typeof obj.d !== "object" || obj.d === null)
      return null;
    const clean = {};
    for (const [k, v] of Object.entries(obj.d)) {
      if (!ALLOWED.has(k)) continue;
      if (typeof v !== "string" || isLocalOnly(v)) continue;
      clean[k] = v;
    }
    return Object.keys(clean).length ? clean : null;
  } catch {
    return null;
  }
}

// Labels of the setting groups present in a validated share payload.
export function describeShare(data) {
  return SHAREABLE.filter((g) =>
    g.keys.some((n) => StorageKeys[n] && StorageKeys[n] in data),
  ).map((g) => g.label);
}
