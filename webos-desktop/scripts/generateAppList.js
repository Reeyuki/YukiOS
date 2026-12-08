import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "fs";
import { resolve, dirname, join } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

function extractGameIds() {
  const content = readFileSync(
    resolve(ROOT, "src/games/gamesList.js"),
    "utf-8",
  );
  const ids = new Set();
  const keyRegex = /^\s\s(\w+):\s*\{/gm;
  let match;
  while ((match = keyRegex.exec(content)) !== null) {
    ids.add(match[1]);
  }
  return ids;
}

async function extractAppIds() {
  const appsDir = resolve(ROOT, "src/registry/apps");
  const files = readdirSync(appsDir)
    .filter((file) => file.endsWith(".js"))
    .sort();

  const ids = new Set();
  for (const file of files) {
    const module = await import(pathToFileURL(join(appsDir, file)).href);
    const serviceKey = module.default && module.default.serviceKey;
    if (serviceKey) ids.add(serviceKey);
  }
  return ids;
}

function extractInstalledAppIds() {
  const content = readFileSync(
    resolve(ROOT, "src/games/gameDescriptions.js"),
    "utf-8",
  );
  const ids = new Set();
  const keyRegex = /^\s{2}(\w+):\s*\{/gm;
  let match;
  while ((match = keyRegex.exec(content)) !== null) {
    ids.add(match[1]);
  }
  return ids;
}

const ids = new Set([
  ...extractGameIds(),
  ...(await extractAppIds()),
  ...extractInstalledAppIds(),
]);
const list = [...ids].map((id) => id.toLowerCase()).sort();

const outDir = resolve(ROOT, "public");
mkdirSync(outDir, { recursive: true });
writeFileSync(
  resolve(outDir, "app-list.json"),
  JSON.stringify(list, null, 2) + "\n",
);
console.log(`Generated app-list.json with ${list.length} app ids.`);
