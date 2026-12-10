import { audioMixer } from "../audioMixer.js";
import { performanceManager } from "../shared/performanceManager.js";
import { getThemeColors } from "../shared/themeEngine.js";
import { resolveIconUrl } from "../shared/assetResolver.js";
import { $, $$, createElement } from "../shared/domUtils.js";
import { applyResolution as applyResolutionTransform } from "../resolution/resolutionManager.js";
import { animateThemeChange } from "./themeTransition.js";
import { initThemeEffects } from "../shared/themeEffects.js";
import { os, StorageKeys, BusEvents } from "../framework.js";
const desktop = $("#desktop");

const LIGHT_THEMES = new Set([
  "light",
  "arctic",
  "nordic",
  "sakura",
  "cherry",
  "github-light",
  "minimal-gray",
  "paper",
  "windows-fluent",
  "material-you",
  "sepia",
  "frutiger-aero",
  "gameboy",
  "solarized-light",
  "mint",
  "cream",
  "neumorphism",
  "y2k",
]);

export function applyTheme(theme, getCustomColors) {
  const prefersDark =
    window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
  const effective = theme === "auto" ? (prefersDark ? "dark" : "light") : theme;
  animateThemeChange(() => {
    document.documentElement.setAttribute("data-theme", effective);
    document.documentElement.setAttribute(
      "data-theme-mode",
      LIGHT_THEMES.has(effective) ? "light" : "dark",
    );
  });

  requestAnimationFrame(() => {
    let styleEl = $("#yukios-theme-override");
    if (!styleEl) {
      styleEl = createElement("style");
      styleEl.id = "yukios-theme-override";
      document.head.appendChild(styleEl);
    }

    let customCSS = "";
    if (effective === "light") {
      customCSS = `:root { --window-bg-color: #f2f2f2; --text-color: #111; }`;
    }

    const themeColors = getThemeColors(effective);
    if (themeColors) {
      Object.entries(themeColors).forEach(([varName, value]) => {
        customCSS += `:root[data-theme], :root[n] { --${varName}: ${value}; }\n`;
      });
    }
    const customColors = getCustomColors();
    if (customColors) {
      Object.entries(customColors).forEach(([varName, value]) => {
        customCSS += `:root[data-theme], :root[n] { --${varName}: ${value}; }\n`;
      });
    }

    styleEl.textContent = customCSS;
  });
  initThemeEffects();
}

export function applyWindowTransparency(value) {
  const opacity = Math.max(0.2, Math.min(1, Number(value)));
  let styleEl = $("#yukios-transparency-override");
  if (!styleEl) {
    styleEl = createElement("style");
    styleEl.id = "yukios-transparency-override";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent =
    opacity < 1 ? `.window { opacity: ${opacity} !important; }` : "";
}

export function applyTransparentUI(enabled) {
  document.documentElement.classList.toggle("transparent-ui", enabled);
}

const TRANSPARENCY_PART_CLASSES = {
  taskbar: "tp-taskbar",
  windowHeader: "tp-window-header",
  windowBody: "tp-window-body",
  startMenu: "tp-start-menu",
  contextMenus: "tp-context",
  tray: "tp-tray",
};

export function applyTransparencyParts(parts) {
  if (!parts || typeof parts !== "object") return;
  Object.entries(TRANSPARENCY_PART_CLASSES).forEach(([key, className]) => {
    document.documentElement.classList.toggle(className, !!parts[key]);
  });
}

const TRANSPARENCY_BLUR_VARS = {
  window: "--tp-blur-window",
  taskbar: "--tp-blur-taskbar",
  startMenu: "--tp-blur-startmenu",
  context: "--tp-blur-context",
  tray: "--tp-blur-tray",
};

export function applyTransparencyBlur(blur) {
  if (!blur || typeof blur !== "object") return;
  Object.entries(TRANSPARENCY_BLUR_VARS).forEach(([key, varName]) => {
    const value = blur[key];
    if (typeof value === "number") {
      document.documentElement.style.setProperty(varName, `${value}px`);
    }
  });
}

export function applySound(enabled, volume) {
  const vol = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 1;
  audioMixer().setMaster(enabled ? vol : 0);
}

export function applyGuiScale(scale) {
  document.documentElement.style.setProperty(
    "--gui-scale",
    String(scale / 100),
  );
}

export function applyVirtualResolution(resolution, guiScale) {
  applyResolutionTransform(resolution, guiScale);
}

export function applyFontSize(size) {
  document.documentElement.style.setProperty(
    "--font-size-scale",
    String(size / 100),
  );
}

export function applyCursor(dataUrl) {
  const styleId = "yukios-custom-cursor";
  if (dataUrl) {
    $("#yukios-miku-cursor")?.remove();
    stopMikuFollower();
  }
  const existing = $("#" + styleId);
  if (!dataUrl) {
    existing?.remove();
    return;
  }

  const safeUrl = String(dataUrl).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const css = `
    html, body, body * { cursor: url("${safeUrl}") 0 0, auto !important; }
    input, textarea { cursor: text !important; }
  `;

  const el = existing || createElement("style");
  el.id = styleId;
  el.textContent = css;
  if (!existing) document.head.appendChild(el);
  else document.head.appendChild(el);
}

const MIKU_HOTSPOTS = {
  default: [0, 0],
  pointer: [5, 1],
  text: [15, 16],
  wait: [0, 0],
  "not-allowed": [15, 15],
  move: [15, 16],
};

let mikuFollowerEl = null;
let mikuFollowerRole = "";

function mikuRoleForTarget(target) {
  if (!target) return "default";
  if (target.closest('[aria-busy="true"]')) return "wait";
  if (target.closest(":disabled")) return "not-allowed";
  if (
    target.closest(
      'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), textarea, [contenteditable="true"]',
    )
  )
    return "text";
  if (target.closest('a, button, select, label, summary, [role="button"]'))
    return "pointer";
  if (target.closest('[draggable="true"]')) return "move";
  return "default";
}

function hideMikuFollower() {
  if (mikuFollowerEl) mikuFollowerEl.style.opacity = "0";
}

function stopMikuFollower() {
  document.removeEventListener("pointermove", handleMikuPointerMove);
  document.documentElement.removeEventListener("mouseleave", hideMikuFollower);
  mikuFollowerEl?.remove();
  mikuFollowerEl = null;
  mikuFollowerRole = "";
}

function handleMikuPointerMove(event) {
  if (!mikuFollowerEl) return;
  if (
    event.pointerType &&
    event.pointerType !== "mouse" &&
    event.pointerType !== "pen"
  )
    return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("iframe")) {
    hideMikuFollower();
    return;
  }
  const role = mikuRoleForTarget(target);
  if (role !== mikuFollowerRole) {
    mikuFollowerRole = role;
    const sprite = mikuFollowerEl.firstElementChild;
    if (sprite) sprite.className = `miku-sprite miku-sprite--${role}`;
  }
  const hotspot = MIKU_HOTSPOTS[role];
  const scaleMatch = document.documentElement.style.transform.match(
    /scale\(([^,)]+)(?:,\s*([^)]+))?\)/,
  );
  const scaleX = scaleMatch ? parseFloat(scaleMatch[1]) || 1 : 1;
  const scaleY = scaleMatch
    ? parseFloat(scaleMatch[2] ?? scaleMatch[1]) || 1
    : 1;
  mikuFollowerEl.style.opacity = "1";
  mikuFollowerEl.style.transform = `translate(${event.clientX / scaleX - hotspot[0]}px, ${event.clientY / scaleY - hotspot[1]}px)`;
}

function syncMikuAnimation() {
  if (!mikuFollowerEl) return;
  const raw = os.storage.get(StorageKeys.mikuCursorAnimation);
  const animated = raw == null || raw === true || raw === "true" || raw === "1";
  mikuFollowerEl.dataset.static = String(!animated);
}

export function applyMikuCursor(enabled) {
  const styleId = "yukios-miku-cursor";
  const existing = $("#" + styleId);
  if (!enabled) {
    existing?.remove();
    stopMikuFollower();
    return;
  }
  if (existing) {
    syncMikuAnimation();
    return;
  }
  if (document.getElementById("yukios-custom-cursor")) return;
  const spriteUrl = (role) =>
    resolveIconUrl(`static/cursors/miku/${role}-sprite.webp`);
  const stillUrl = (role) => resolveIconUrl(`static/cursors/miku/${role}.webp`);
  const el = createElement("style");
  el.id = styleId;
  el.textContent = `
    html, body, body * { cursor: none !important; }
    #yukios-miku-cursor-el .miku-sprite { width: 32px; height: 32px; background-repeat: no-repeat; }
    #yukios-miku-cursor-el .miku-sprite--default { background-image: url("${spriteUrl("default")}"); animation: miku-frames-8 928ms steps(8) infinite; }
    #yukios-miku-cursor-el .miku-sprite--pointer { background-image: url("${spriteUrl("pointer")}"); animation: miku-frames-8 1228ms steps(8) infinite; }
    #yukios-miku-cursor-el .miku-sprite--wait { background-image: url("${spriteUrl("wait")}"); animation: miku-frames-8 928ms steps(8) infinite; }
    #yukios-miku-cursor-el .miku-sprite--text { background-image: url("${stillUrl("text")}"); }
    #yukios-miku-cursor-el .miku-sprite--not-allowed { background-image: url("${stillUrl("not-allowed")}"); }
    #yukios-miku-cursor-el .miku-sprite--move { background-image: url("${stillUrl("move")}"); }
    @keyframes miku-frames-8 { to { background-position-x: -256px; } }
    #yukios-miku-cursor-el[data-static="true"] .miku-sprite { animation: none; }
    html[data-performance="potato"] #yukios-miku-cursor-el .miku-sprite { animation: none !important; }
  `;
  document.head.appendChild(el);
  const follower = createElement("div");
  follower.id = "yukios-miku-cursor-el";
  follower.style.cssText =
    "position:fixed;left:0;top:0;width:32px;height:32px;z-index:97000;pointer-events:none;opacity:0;will-change:transform;";
  const sprite = createElement("div");
  sprite.className = "miku-sprite miku-sprite--default";
  follower.appendChild(sprite);
  document.body.appendChild(follower);
  mikuFollowerEl = follower;
  mikuFollowerRole = "default";
  syncMikuAnimation();
  const probe = new Image();
  probe.onerror = () => {
    document.getElementById(styleId)?.remove();
    stopMikuFollower();
  };
  probe.src = spriteUrl("default");
  document.addEventListener("pointermove", handleMikuPointerMove);
  document.documentElement.addEventListener("mouseleave", hideMikuFollower);
}

export function applyDesktopStretchScrollDisabled(disabled) {
  if (!desktop) return;
  desktop.style.overflow = disabled ? "hidden" : "auto";

  const desktopRect = desktop.getBoundingClientRect();
  const windows = $$(".window");
  windows.forEach((win) => {
    if (!(win instanceof HTMLElement)) return;
    if (win.dataset.fullscreen === "true") return;

    const rect = win.getBoundingClientRect();
    const currentPos = getComputedStyle(win).position;

    if (disabled) {
      if (currentPos === "fixed") return;
      win.style.left = `${rect.left}px`;
      win.style.top = `${rect.top}px`;
      win.style.position = "fixed";
    } else {
      if (currentPos !== "fixed") return;
      const left = rect.left - desktopRect.left + desktop.scrollLeft;
      const top = rect.top - desktopRect.top + desktop.scrollTop;
      win.style.left = `${left}px`;
      win.style.top = `${top}px`;
      win.style.position = "absolute";
    }
  });
}

export function applyStartMenuSize(width, height) {
  const el = $("#start-menu") || $(".start-menu");
  if (el) {
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
  }
}

export function applyStartMenuCats(cats) {
  const el = $("#start-menu") || $(".start-menu");
  if (!el) return;
  const catNames = ["menu", "games", "system", "favorites", "settingsApp"];
  catNames.forEach((catName) => {
    const catEl =
      catName === "menu"
        ? el.querySelector('.start-cat[data-cat="all"]')
        : el.querySelector(`.start-cat[data-cat="${catName}"]`);
    if (catEl) catEl.style.display = cats[catName] !== false ? "flex" : "none";
  });
}

export function applyTrayEnabled(enabled) {
  const trayEl = $("#app-tray");
  if (trayEl) trayEl.style.display = enabled ? "flex" : "none";
}

export const FONT_MAP = {
  opensans: {
    family: "Open Sans",
    stack: '"Open Sans", sans-serif',
    url: "https://gcore.jsdelivr.net/fontsource/fonts/open-sans:vf@latest/latin-wght-normal.woff2",
    format: "woff2-variations",
    weight: "300 800",
  },
  inter: {
    family: "Inter",
    stack: '"Inter", sans-serif',
    url: "https://gcore.jsdelivr.net/gh/rsms/inter@master/docs/font-files/Inter-Regular.woff2",
    format: "woff2",
  },
  rubik: {
    family: "Rubik",
    stack: '"Rubik", sans-serif',
    url: "https://gcore.jsdelivr.net/fontsource/fonts/rubik:vf@latest/latin-wght-normal.woff2",
    format: "woff2-variations",
    weight: "300 900",
  },
  sora: {
    family: "Sora",
    stack: '"Sora", sans-serif',
    url: "https://gcore.jsdelivr.net/fontsource/fonts/sora:vf@latest/latin-wght-normal.woff2",
    format: "woff2-variations",
    weight: "100 800",
  },
  jetbrainsmono: {
    family: "JetBrains Mono",
    stack: '"JetBrains Mono", monospace',
    url: "https://gcore.jsdelivr.net/gh/JetBrains/JetBrainsMono/web/woff2/JetBrainsMono-Regular.woff2",
    format: "woff2",
  },
  monocraft: {
    family: "Monocraft",
    stack: '"Monocraft", monospace',
    url: "https://gcore.jsdelivr.net/gh/IdreesInc/Monocraft@main/dist/Monocraft-ttf/Monocraft.ttf",
    format: "truetype",
  },
};

// Registers each font under a preview-only family name so pickers can render
// every option in its own typeface without applying it to the whole UI.
export function ensureFontPreviewFaces() {
  if (document.getElementById("font-preview-faces")) return;
  const style = createElement("style");
  style.id = "font-preview-faces";
  style.textContent = Object.entries(FONT_MAP)
    .map(
      ([key, f]) =>
        `@font-face{font-family:'YukiPrev-${key}';src:url('${f.url}') format('${f.format}');font-weight:${f.weight || "normal"};font-style:normal;font-display:swap}`,
    )
    .join("\n");
  document.head.appendChild(style);
}

export function applyFontFamily(fontFamily, customFontData = null) {
  const fontConfig =
    customFontData || FONT_MAP[fontFamily] || FONT_MAP.opensans;

  const style = createElement("style");
  style.textContent = `
@font-face {
    font-family: '${fontConfig.family}';
    src: url('${fontConfig.url}') format('${fontConfig.format}');
    font-weight: ${fontConfig.weight || "normal"};
    font-style: normal;
}
*, *::before, *::after {
    font-family: ${fontConfig.stack} !important;
}
`;
  document.head.appendChild(style);

  document.documentElement.style.setProperty("--font-ui", fontConfig.stack);
}

export function applyUiDensity(density) {
  const densityMap = {
    compact: 0.75,
    comfortable: 1,
    spacious: 1.25,
  };
  const densityValue = densityMap[density] || 1;
  document.documentElement.style.setProperty(
    "--spacing-scale",
    String(densityValue),
  );
}

export function applyDesktopIconSize(size) {
  const iconSize = Math.max(32, Math.min(128, Number(size) || 48));
  document.documentElement.style.setProperty("--icon-w", `${iconSize + 32}px`);
  document.documentElement.style.setProperty("--icon-img-s", `${iconSize}px`);
  document.documentElement.style.setProperty("--icon-h", `${iconSize + 44}px`);
}

export function applyTaskbarScale(scale) {
  const s = Math.max(50, Math.min(200, Number(scale) || 100)) / 100;
  document.documentElement.style.setProperty("--taskbar-scale", String(s));
  document.documentElement.style.setProperty("--taskbar-h", `${3.2 * s}em`);
  document.documentElement.style.setProperty("--taskbar-v-w", `${3.2 * s}em`);
}

export function applyDockIconSize(size) {
  const iconSize = Math.max(28, Math.min(80, Number(size) || 43));
  document.documentElement.style.setProperty(
    "--dock-icon-size",
    `${iconSize}px`,
  );
}

export function applyDockScale(scale) {
  const s = Math.max(50, Math.min(200, Number(scale) || 100)) / 100;
  document.documentElement.style.setProperty("--dock-scale", String(s));
}

export function applyDockAnimationSpeed(speed) {
  const s = Math.max(0.05, Math.min(0.5, Number(speed) || 0.2));
  document.documentElement.style.setProperty("--dock-anim-speed", `${s}s`);
}

export function applyThemeConfig(config) {
  if (!config || typeof config !== "object") return;
  if (config.fontFamily && typeof config.fontFamily === "string") {
    applyFontFamily(config.fontFamily);
    os.storage.set(StorageKeys.fontFamily, config.fontFamily);
  }
  if (config.density && typeof config.density === "string") {
    applyUiDensity(config.density);
    os.storage.set(StorageKeys.uiDensity, config.density);
  }
  if (
    typeof config.windowTransparency === "number" &&
    Number.isFinite(config.windowTransparency)
  ) {
    const pct = Math.max(
      20,
      Math.min(100, Math.round(config.windowTransparency)),
    );
    applyWindowTransparency(pct / 100);
    os.storage.set(StorageKeys.windowTransparency, String(pct));
  }
  os.events.emit(BusEvents.SETTINGS_CHANGED, {
    key: "themeConfig",
    value: config,
  });
}
