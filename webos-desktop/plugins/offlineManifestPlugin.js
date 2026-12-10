import { createHash } from "crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "fs";
import { join, relative, resolve, sep } from "path";

const SHELL_EXCLUDE = [
  /^sw\.js$/,
  /^offline-manifest\.js$/,
  /^offline-packs\.json$/,
  /^_headers$/,
  /^_redirects$/,
  /^googlef.*\.html$/,
  /^robots\.txt$/,
  /^sitemap\.xml$/,
  /^bundle-stats\.txt$/,
  /^skybox\//,
  /^iso\//,
  /^s\//,
  /^remote\//,
  /^app\//,
  /^class\//,
  /^games\//,
  /^feature\//,
  /^(features|apps|games|404)\.html$/,
  /\.map$/,
];
const MAX_SHELL_FILE_BYTES = 6 * 1024 * 1024;

const PACK_DEFINITIONS = [
  {
    id: "emulators-dos",
    title: "DOS emulator",
    description: "js-dos runtime for DOS games and programs.",
    icon: "fas fa-floppy-disk",
    dirs: ["apps/jsdos"],
  },
  {
    id: "emulators-pc",
    title: "x86 PC emulator",
    description: "v86 runtime and BIOS images for virtual machines.",
    icon: "fas fa-computer",
    dirs: ["apps/v86", "bios"],
  },
  {
    id: "emulators-3ds",
    title: "3DS emulator",
    description: "Azahar runtime for Nintendo 3DS games.",
    icon: "fas fa-gamepad",
    dirs: ["apps/azahar"],
  },
  {
    id: "terminal-tools",
    title: "Terminal tools",
    description: "btop, lavat, cmatrix and the IRC client.",
    icon: "fas fa-terminal",
    dirs: ["apps/btop", "apps/lavat", "apps/cmatrix", "apps/kiwiirc"],
  },
  {
    id: "sounds",
    title: "Sounds and music",
    description: "System sounds and bundled audio.",
    icon: "fas fa-music",
    dirs: ["audio"],
  },
  {
    id: "wallpapers",
    title: "Wallpapers",
    description: "The full wallpaper collection.",
    icon: "fas fa-image",
    dirs: ["wallpapers"],
  },
  {
    id: "icons",
    title: "App icons",
    description: "Icons and thumbnails used by apps and games.",
    icon: "fas fa-icons",
    dirs: ["icons"],
  },
];

function walk(dir, base, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, out);
    else if (entry.isFile()) {
      out.push({
        path: relative(base, full).split(sep).join("/"),
        size: statSync(full).size,
        full,
      });
    }
  }
}

function buildShell(outDir) {
  const files = [];
  walk(outDir, outDir, files);
  const shell = files
    .filter(
      (f) =>
        f.size <= MAX_SHELL_FILE_BYTES &&
        !SHELL_EXCLUDE.some((re) => re.test(f.path)),
    )
    .sort((a, b) => a.path.localeCompare(b.path));
  const hash = createHash("sha256");
  for (const f of shell) {
    hash.update(f.path);
    hash.update(readFileSync(f.full));
  }
  return {
    version: hash.digest("hex").slice(0, 12),
    files: shell.map((f) => ({ path: f.path, size: f.size })),
  };
}

function buildPacks(staticDir) {
  return PACK_DEFINITIONS.map((def) => {
    const files = [];
    for (const dir of def.dirs) {
      const root = resolve(staticDir, dir);
      if (existsSync(root)) walk(root, staticDir, files);
    }
    const list = files
      .map((f) => ({ path: f.path, size: f.size }))
      .sort((a, b) => a.path.localeCompare(b.path));
    return {
      id: def.id,
      title: def.title,
      description: def.description,
      icon: def.icon,
      size: list.reduce((sum, f) => sum + f.size, 0),
      files: list,
    };
  }).filter((pack) => pack.files.length > 0);
}

export function offlineManifestPlugin({ outDir, staticDir, enabled }) {
  return {
    name: "offline-manifest",
    apply: "build",
    enforce: "post",
    closeBundle: {
      order: "post",
      handler() {
        if (!enabled || !existsSync(outDir)) return;
        const shell = buildShell(outDir);
        writeFileSync(
          join(outDir, "offline-manifest.js"),
          `self.YUKIOS_OFFLINE = ${JSON.stringify(shell)};\n`,
        );
        writeFileSync(
          join(outDir, "offline-packs.json"),
          JSON.stringify({
            version: shell.version,
            packs: buildPacks(staticDir),
          }),
        );
        console.log(
          `[offline-manifest] ${shell.files.length} shell files, version ${shell.version}`,
        );
      },
    },
  };
}
