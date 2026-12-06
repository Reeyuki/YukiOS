import { resolveGhUrl } from "../shared/assetResolver.js";

const PACK_PREFIX = "yukios-pack-";
const SHELL_PREFIX = "yukios-shell-";
const RUNTIME_CACHES = ["yukios-runtime-v1", "yukios-runtime-v2"];
const RUNTIME_SIZE_HEADER = "x-yukios-size";
export const RUNTIME_BUDGET_BYTES = 50 * 1024 * 1024;
const STATIC_BASE =
  "https://gcore.jsdelivr.net/gh/NaoTomori1/yukios@main/static/";
const CONCURRENCY = 4;

let catalogPromise = null;

export function offlineSupported() {
  return typeof caches !== "undefined" && "serviceWorker" in navigator;
}

export function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch("offline-packs.json", { cache: "no-cache" })
      .then((res) => {
        if (!res.ok) throw new Error(`catalog ${res.status}`);
        return res.json();
      })
      .catch((error) => {
        catalogPromise = null;
        throw error;
      });
  }
  return catalogPromise;
}

function cacheKey(path) {
  return `${window.location.origin}/static/${path}`;
}

function remoteUrl(path) {
  return resolveGhUrl(STATIC_BASE + path);
}

export async function getInstalledPacks() {
  const installed = new Map();
  for (const name of await caches.keys()) {
    if (!name.startsWith(PACK_PREFIX)) continue;
    const cache = await caches.open(name);
    const meta = await cache.match(`${window.location.origin}/__pack-meta__`);
    const data = meta ? await meta.json() : null;
    installed.set(name.slice(PACK_PREFIX.length), data);
  }
  return installed;
}

export async function downloadPack(pack, { onProgress, signal } = {}) {
  const name = PACK_PREFIX + pack.id;
  const cache = await caches.open(name);
  const total = pack.files.reduce((sum, f) => sum + f.size, 0);
  let done = 0;
  let completed = 0;
  const queue = [...pack.files];

  const worker = async () => {
    while (queue.length) {
      if (signal && signal.aborted)
        throw new DOMException("Aborted", "AbortError");
      const file = queue.shift();
      const key = cacheKey(file.path);
      if (await cache.match(key)) {
        done += file.size;
        completed++;
      } else {
        const response = await fetch(remoteUrl(file.path), {
          mode: "cors",
          signal,
        });
        if (!response.ok)
          throw new Error(`HTTP ${response.status}: ${file.path}`);
        await cache.put(key, response);
        done += file.size;
        completed++;
      }
      if (onProgress)
        onProgress({ done, total, completed, count: pack.files.length });
    }
  };

  try {
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    await cache.put(
      `${window.location.origin}/__pack-meta__`,
      new Response(
        JSON.stringify({
          size: total,
          count: pack.files.length,
          installedAt: Date.now(),
        }),
        { headers: { "Content-Type": "application/json" } },
      ),
    );
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
}

export function deletePack(id) {
  return caches.delete(PACK_PREFIX + id);
}

export async function clearRuntimeCache() {
  const results = await Promise.all(
    RUNTIME_CACHES.map((n) => caches.delete(n)),
  );
  return results.some(Boolean);
}

async function cacheBytes(cache) {
  let bytes = 0;
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    if (!response) continue;
    bytes += (await response.blob()).size;
  }
  return bytes;
}

async function runtimeBytes() {
  if (!(await caches.has(RUNTIME_CACHES[1]))) return 0;
  const cache = await caches.open(RUNTIME_CACHES[1]);
  let bytes = 0;
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    if (response)
      bytes += Number(response.headers.get(RUNTIME_SIZE_HEADER)) || 0;
  }
  return bytes;
}

export async function getShellStatus() {
  const names = (await caches.keys()).filter((n) => n.startsWith(SHELL_PREFIX));
  if (!names.length) return { ready: false, files: 0, bytes: 0, version: null };
  const cache = await caches.open(names[0]);
  const keys = await cache.keys();
  return {
    ready: keys.length > 0,
    files: keys.length,
    bytes: await cacheBytes(cache),
    version: names[0].slice(SHELL_PREFIX.length),
  };
}

export async function getStorageUsage() {
  if (!navigator.storage || !navigator.storage.estimate)
    return { usage: 0, quota: 0 };
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const temporary = await runtimeBytes();
  return { usage, quota, temporary };
}

export async function requestPersistence() {
  if (navigator.storage && navigator.storage.persist) {
    try {
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }
  return false;
}
