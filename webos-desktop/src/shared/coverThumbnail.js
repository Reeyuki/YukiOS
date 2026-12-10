import { generateThumbnail } from "../fileDisplay.js";

const COVER_THUMB_SIZE = 320;
const CACHE_LIMIT = 400;
const cache = new Map();

export function getCoverThumbnail(src, maxDimension = COVER_THUMB_SIZE) {
  if (typeof src !== "string" || !src) return Promise.resolve(src);
  if (src.startsWith("data:") || src.startsWith("blob:"))
    return Promise.resolve(src);
  const key = `${maxDimension}|${src}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const pending = generateThumbnail(src, maxDimension);
  cache.set(key, pending);
  if (cache.size > CACHE_LIMIT) {
    cache.delete(cache.keys().next().value);
  }
  return pending;
}

const coverObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target;
      coverObserver.unobserve(img);
      const src = img.dataset.coverSrc;
      if (!src) continue;
      const size = parseInt(img.dataset.coverSize, 10) || COVER_THUMB_SIZE;
      getCoverThumbnail(src, size).then((thumb) => {
        if (!img.isConnected) return;
        img.src = thumb;
        const tile = img.closest("[data-app-id]");
        if (tile && tile.style.getPropertyValue("--tile-art")) {
          tile.style.setProperty("--tile-art", `url("${thumb}")`);
        }
      });
    }
  },
  { rootMargin: "300px" },
);

export function bindCoverThumbnails(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  root
    .querySelectorAll("img[data-cover-src]")
    .forEach((img) => coverObserver.observe(img));
}
