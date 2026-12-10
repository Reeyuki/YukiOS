try {
  importScripts("./offline-manifest.js");
} catch {}

const IS_LOCALHOST = (() => {
  const host = self.location.hostname;
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".localhost")
  );
})();

const OFFLINE = self.YUKIOS_OFFLINE || null;
const SHELL_PREFIX = "yukios-shell-";
const SHELL_CACHE = OFFLINE ? SHELL_PREFIX + OFFLINE.version : null;
const RUNTIME_CACHE = "yukios-runtime-v2";
const OLD_RUNTIME_CACHES = ["yukios-runtime-v1"];
const PACK_PREFIX = "yukios-pack-";
const OVERRIDES_CACHE = "yukios-system-overrides-v1";
const LEGACY_PREFIX = "yukios-pwa-cache-";
const RUNTIME_BUDGET_BYTES = 50 * 1024 * 1024;
const RUNTIME_ENTRY_MAX_BYTES = 2 * 1024 * 1024;
const RUNTIME_SIZE_HEADER = "x-yukios-size";
const RUNTIME_TIME_HEADER = "x-yukios-at";
const SKIP_EXTENSIONS =
  /\.(wasm|data|mem|pck|bin|iso|img|zip|7z|rar|gz|tar|jar|swf|unityweb|mp4|webm|mkv|avi|mov|mp3|ogg|wav|flac|m4a|pdf|rom|nes|sfc|gba|gb|gbc|nds|n64|z64)$/i;
const SKIP_CONTENT_TYPES = /^(video|audio)\/|zip|octet-stream|wasm/i;
const NAVIGATION_TIMEOUT_MS = 4000;
const BYPASS_PREFIXES = ["/s/", "/remote/", "/api/"];
const RUNTIME_CROSS_ORIGIN_HOSTS = [
  "gcore.jsdelivr.net",
  "cdn.jsdelivr.net",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
];
const FALLBACK_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>YukiOS is offline</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1e1e1e;color:#eee;font-family:system-ui,sans-serif;text-align:center}main{max-width:26rem;padding:2rem}button{margin-top:1rem;padding:.6rem 1.2rem;border:0;border-radius:.5rem;background:#4a90e2;color:#fff;font-size:1rem;cursor:pointer}</style></head><body><main><h1>You are offline</h1><p>YukiOS has not been cached on this device yet. Connect to the internet once and reload to enable offline use.</p><button onclick="location.reload()">Try again</button></main></body></html>`;

const overrideMap = new Map();

function asUrl(path) {
  return new URL(path, self.registration.scope).toString();
}

async function loadOverridesFromCache() {
  const cache = await caches.open(OVERRIDES_CACHE);
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    if (!response) continue;
    overrideMap.set(new URL(request.url).pathname, await response.text());
  }
}

async function storeOverride(pathname, content) {
  overrideMap.set(pathname, content);
  const cache = await caches.open(OVERRIDES_CACHE);
  await cache.put(
    new Request(self.location.origin + pathname),
    new Response(content),
  );
}

async function clearOverride(pathname) {
  overrideMap.delete(pathname);
  const cache = await caches.open(OVERRIDES_CACHE);
  await cache.delete(self.location.origin + pathname);
}

function mimeForOverride(path) {
  if (path.endsWith(".js") || path.endsWith(".mjs")) return "text/javascript";
  if (path.endsWith(".css")) return "text/css";
  if (path.endsWith(".json")) return "application/json";
  return "application/octet-stream";
}

loadOverridesFromCache();

function shellUrls() {
  if (!OFFLINE) return [];
  const urls = OFFLINE.files.map((f) => asUrl("./" + f.path));
  urls.push(asUrl("./"));
  return urls;
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  const queue = shellUrls();
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.shift();
      if (await cache.match(url)) continue;
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) throw new Error(`precache ${response.status} ${url}`);
      await cache.put(url, response);
    }
  });
  await Promise.all(workers);
}

self.addEventListener("install", (event) => {
  if (IS_LOCALHOST || !SHELL_CACHE) {
    self.skipWaiting();
    return;
  }
  event.waitUntil(precacheShell());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      if (IS_LOCALHOST) {
        await Promise.all(
          keys
            .filter(
              (k) =>
                k.startsWith(LEGACY_PREFIX) ||
                k.startsWith(SHELL_PREFIX) ||
                k.startsWith(PACK_PREFIX) ||
                k === RUNTIME_CACHE ||
                OLD_RUNTIME_CACHES.includes(k) ||
                k === OVERRIDES_CACHE,
            )
            .map((k) => caches.delete(k)),
        );
        overrideMap.clear();
        await self.clients.claim();
        return;
      }
      await Promise.all(
        keys
          .filter(
            (k) =>
              k.startsWith(LEGACY_PREFIX) ||
              OLD_RUNTIME_CACHES.includes(k) ||
              (k.startsWith(SHELL_PREFIX) && k !== SHELL_CACHE),
          )
          .map((k) => caches.delete(k)),
      );
      await purgeRuntime();
      await self.clients.claim();
      loadOverridesFromCache();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data && event.data.type === "SYSTEM_OVERRIDES_PUSH") {
    const incoming = (event.data && event.data.overrides) || {};
    event.waitUntil(
      (async () => {
        for (const pathname of [...overrideMap.keys()]) {
          if (!Object.prototype.hasOwnProperty.call(incoming, pathname))
            await clearOverride(pathname);
        }
        for (const pathname of Object.keys(incoming)) {
          await storeOverride(pathname, incoming[pathname]);
        }
        const port = event.ports && event.ports[0];
        if (port) port.postMessage({ ok: true });
      })(),
    );
  }
});

function cacheOk(response) {
  return response && response.ok && response.type !== "opaque";
}

function isRuntimeCandidate(url) {
  if (url.pathname.includes("/static/")) return false;
  return !SKIP_EXTENSIONS.test(url.pathname);
}

function runtimeEntrySize(cached) {
  return Number(cached.headers.get(RUNTIME_SIZE_HEADER)) || 0;
}

async function trimRuntime(cache) {
  const entries = [];
  let total = 0;
  for (const request of await cache.keys()) {
    const cached = await cache.match(request);
    if (!cached) continue;
    const size = runtimeEntrySize(cached);
    const at = Number(cached.headers.get(RUNTIME_TIME_HEADER)) || 0;
    if (!size || size > RUNTIME_ENTRY_MAX_BYTES) {
      await cache.delete(request);
      continue;
    }
    total += size;
    entries.push({ request, size, at });
  }
  entries.sort((a, b) => a.at - b.at);
  for (const entry of entries) {
    if (total <= RUNTIME_BUDGET_BYTES) break;
    await cache.delete(entry.request);
    total -= entry.size;
  }
}

async function purgeRuntime() {
  if (await caches.has(RUNTIME_CACHE))
    await trimRuntime(await caches.open(RUNTIME_CACHE));
}

async function putRuntime(request, response) {
  if (!cacheOk(response)) return;
  const type = response.headers.get("content-type") || "";
  if (SKIP_CONTENT_TYPES.test(type)) return;
  const declared = Number(response.headers.get("content-length"));
  if (declared > RUNTIME_ENTRY_MAX_BYTES) return;
  const blob = await response.blob();
  if (!blob.size || blob.size > RUNTIME_ENTRY_MAX_BYTES) return;
  const headers = new Headers(response.headers);
  headers.set(RUNTIME_SIZE_HEADER, String(blob.size));
  headers.set(RUNTIME_TIME_HEADER, String(Date.now()));
  const stored = new Response(blob, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  const cache = await caches.open(RUNTIME_CACHE);
  await cache.put(request, stored);
  await trimRuntime(cache);
}

async function matchPack(url) {
  const index = url.pathname.indexOf("/static/");
  if (index === -1) return null;
  const key = self.location.origin + url.pathname.slice(index);
  for (const name of await caches.keys()) {
    if (!name.startsWith(PACK_PREFIX)) continue;
    const cache = await caches.open(name);
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  return null;
}

async function matchShell(request) {
  if (!SHELL_CACHE) return null;
  const cache = await caches.open(SHELL_CACHE);
  return cache.match(request, { ignoreSearch: true });
}

function networkWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

async function handleNavigation(request, event) {
  const url = new URL(request.url);
  const isRoot = url.pathname === new URL(self.registration.scope).pathname;
  try {
    const response = await networkWithTimeout(request, NAVIGATION_TIMEOUT_MS);
    if (response.ok && isRoot && SHELL_CACHE) {
      const cache = await caches.open(SHELL_CACHE);
      event.waitUntil(cache.put(asUrl("./"), response.clone()));
    }
    return response;
  } catch {
    const cached =
      (await matchShell(request)) ||
      (await matchShell(asUrl("./"))) ||
      (await matchShell(asUrl("./index.html")));
    if (cached) return cached;
    return new Response(FALLBACK_PAGE, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function staleWhileRevalidate(request, event) {
  const url = new URL(request.url);
  if (!isRuntimeCandidate(url)) return fetch(request);
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then(async (response) => {
      if (cacheOk(response)) await putRuntime(request, response.clone());
      return response;
    })
    .catch(() => null);
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return (await refresh) || Response.error();
}

async function shellFirst(request, event) {
  const shell = await matchShell(request);
  if (!shell) return null;
  const hashed = /\/assets\/[^/]+\.[A-Za-z0-9_-]{8}\.\w+$/.test(
    new URL(request.url).pathname,
  );
  if (!hashed) {
    event.waitUntil(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            await cache.put(request, response);
          }
        })
        .catch(() => {}),
    );
  }
  return shell;
}

function isBypassed(url) {
  return BYPASS_PREFIXES.some((p) => url.pathname.startsWith(p));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.headers.has("range")) return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;

  if (IS_LOCALHOST) {
    if (request.mode === "navigate") {
      if (!isSameOrigin || isBypassed(url)) return;
      event.respondWith(fetch(request, { cache: "no-store" }));
      return;
    }
    if (isSameOrigin && isBypassed(url)) return;
    if (isSameOrigin && overrideMap.has(url.pathname)) {
      event.respondWith(
        new Response(overrideMap.get(url.pathname), {
          headers: { "Content-Type": mimeForOverride(url.pathname) },
        }),
      );
      return;
    }
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  if (request.mode === "navigate") {
    if (!isSameOrigin || isBypassed(url)) return;
    event.respondWith(handleNavigation(request, event));
    return;
  }

  if (isSameOrigin) {
    if (isBypassed(url)) return;

    if (overrideMap.has(url.pathname)) {
      event.respondWith(
        new Response(overrideMap.get(url.pathname), {
          headers: { "Content-Type": mimeForOverride(url.pathname) },
        }),
      );
      return;
    }

    event.respondWith(
      (async () => {
        const shell = await shellFirst(request, event);
        if (shell) return shell;
        const pack = await matchPack(url);
        if (pack) return pack;
        if (url.pathname.endsWith("/sw.js")) return fetch(request);
        return staleWhileRevalidate(request, event);
      })(),
    );
    return;
  }

  if (url.pathname.includes("/static/")) {
    event.respondWith(
      (async () => {
        const pack = await matchPack(url);
        if (pack) return pack;
        return fetch(request);
      })(),
    );
    return;
  }

  if (RUNTIME_CROSS_ORIGIN_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
