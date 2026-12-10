import { existsSync, mkdirSync, readdirSync, statSync } from "fs";
import { dirname, extname, join, relative } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const wallpapersDir = join(scriptDir, "..", "..", "static", "wallpapers");
const previewsDir = join(wallpapersDir, "previews");
const previewWidth = 480;
const previewQuality = 75;
const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const force = process.argv.includes("--force");

function collectImages(dir) {
  const images = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === "previews") continue;
      images.push(...collectImages(join(dir, entry.name)));
    } else if (
      entry.isFile() &&
      imageExtensions.has(extname(entry.name).toLowerCase())
    ) {
      images.push(join(dir, entry.name));
    }
  }
  return images;
}

const sources = collectImages(wallpapersDir).sort((a, b) => a.localeCompare(b));
let generated = 0;
let skipped = 0;
let sourceBytes = 0;
let previewBytes = 0;

for (const source of sources) {
  const relativePath = relative(wallpapersDir, source);
  const previewPath = join(
    previewsDir,
    relativePath.replace(/\.[^.]+$/, ".webp"),
  );
  mkdirSync(dirname(previewPath), { recursive: true });
  if (
    !force &&
    existsSync(previewPath) &&
    statSync(previewPath).mtimeMs >= statSync(source).mtimeMs
  ) {
    skipped += 1;
    continue;
  }
  await sharp(source)
    .rotate()
    .resize({ width: previewWidth, withoutEnlargement: true })
    .webp({ quality: previewQuality })
    .toFile(previewPath);
  generated += 1;
  sourceBytes += statSync(source).size;
  previewBytes += statSync(previewPath).size;
}

const formatMb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
console.log(
  `Generated ${generated} previews (${skipped} up to date): ${formatMb(sourceBytes)} of source became ${formatMb(previewBytes)}.`,
);
