import { createHash } from "crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "fs";
import { spawnSync } from "child_process";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(scriptDir, "..");
const cacheDir = join(root, "node_modules", ".cache", "yukios-build");

const mode = process.argv[2];
const force = process.argv.includes("--force");

const configs = {
  prod: {
    env: {},
    prebuild: true,
  },
  dev: {
    env: { VITE_DEV_BUILD: "true" },
    prebuild: false,
  },
  single: {
    env: { VITE_SINGLE_FILE: "true" },
    prebuild: false,
  },
  "dev-single": {
    env: { VITE_SINGLE_FILE: "true", VITE_DEV_BUILD: "true" },
    prebuild: false,
  },
  electron: {
    env: { VITE_SINGLE_FILE: "false", VITE_ELECTRON: "true" },
    prebuild: false,
  },
};

const config = configs[mode];
if (!config) {
  console.error(`Unknown build mode: ${mode || "(missing)"}`);
  console.error(`Expected one of: ${Object.keys(configs).join(", ")}`);
  process.exit(1);
}

const inputPaths = [
  "src",
  "public",
  "plugins",
  "scripts",
  "index.html",
  "404.html",
  "dmca.html",
  "vite.config.js",
  "package.json",
  "pnpm-lock.yaml",
  "jsconfig.json",
  "eslint.config.js",
];

function walkFiles(entry, out) {
  let stat;
  try {
    stat = statSync(entry);
  } catch {
    return;
  }
  if (stat.isDirectory()) {
    for (const name of readdirSync(entry).sort()) {
      walkFiles(join(entry, name), out);
    }
    return;
  }
  if (stat.isFile()) out.push(entry);
}

function computeFingerprint() {
  const hash = createHash("sha256");
  hash.update(
    JSON.stringify({ mode, env: config.env, prebuild: config.prebuild }),
  );
  const files = [];
  for (const input of inputPaths) {
    walkFiles(join(root, input), files);
  }
  files.sort();
  for (const file of files) {
    const rel = file.slice(root.length + 1).replace(/\\/g, "/");
    const stat = statSync(file);
    hash.update(rel);
    hash.update("\0");
    hash.update(String(stat.size));
    hash.update("\0");
    hash.update(String(Math.floor(stat.mtimeMs)));
    hash.update("\n");
  }
  return { hash: hash.digest("hex"), fileCount: files.length };
}

function run(command, args, extraEnv = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status == null ? 1 : result.status);
  }
}

function runPrebuild() {
  run(process.execPath, [join(root, "scripts/validateRegistry.js")]);
  run(process.execPath, [join(root, "scripts/generateAppList.js")]);
  run(process.execPath, [join(root, "scripts/fetchFavicons.js")]);
}

const cacheFile = join(cacheDir, `${mode}.json`);
const lastBuildFile = join(cacheDir, "_last.json");
const distIndex = join(root, "dist", "index.html");

const current = computeFingerprint();

if (
  !force &&
  existsSync(cacheFile) &&
  existsSync(lastBuildFile) &&
  existsSync(distIndex)
) {
  try {
    const cached = JSON.parse(readFileSync(cacheFile, "utf-8"));
    const last = JSON.parse(readFileSync(lastBuildFile, "utf-8"));
    if (
      cached.hash === current.hash &&
      last.mode === mode &&
      last.hash === current.hash
    ) {
      console.log(
        `Build skipped (${mode}): source matches existing build (${current.fileCount} files checked).`,
      );
      process.exit(0);
    }
  } catch {}
}

if (config.prebuild) {
  runPrebuild();
}

run("pnpm", ["exec", "vite", "build"], config.env);

const built = computeFingerprint();
mkdirSync(cacheDir, { recursive: true });
const record = {
  mode,
  hash: built.hash,
  fileCount: built.fileCount,
  builtAt: new Date().toISOString(),
};
writeFileSync(cacheFile, JSON.stringify(record, null, 2));
writeFileSync(lastBuildFile, JSON.stringify(record, null, 2));

console.log(`Build cache saved (${mode}).`);
