import { getRawSetting } from "../utils/utils.js";
import { StorageKeys, os, $, createElement } from "../framework.js";
import { playFallApartAnimation } from "./FallApartAnimation.js";
import { playSfx, SystemSfx } from "../sfx/systemSfx.js";

let animToken = 0;

export const OPEN_ANIMATIONS = {
  fade: "fade",
  scaleCenter: "scaleCenter",
  scaleFromSource: "scaleFromSource",
  slideUp: "slideUp",
  slideLeft: "slideLeft",
  slideRight: "slideRight",
  instant: "instant",
  glassBlurin: "glassBlurin",
  elasticBounce: "elasticBounce",
  blurReveal: "blurReveal",
  perspective3D: "perspective3D",
  cornerUnfold: "cornerUnfold",
  slideInGrowth: "slideInGrowth",
  springPop: "springPop",
  dropIn: "dropIn",
  flipIn: "flipIn",
  doorSwing: "doorSwing",
  irisReveal: "irisReveal",
  wipeReveal: "wipeReveal",
  crtOn: "crtOn",
  riseBlur: "riseBlur",
  zoomThrough: "zoomThrough",
};

export const CLOSE_ANIMATIONS = {
  scaleDownCenter: "scaleDownCenter",
  scaleToOrigin: "scaleToOrigin",
  fadeOut: "fadeOut",
  slideDown: "slideDown",
  burn: "burn",
  instant: "instant",
  shrinkToPoint: "shrinkToPoint",
  dissolveBlur: "dissolveBlur",
  zoomToDock: "zoomToDock",
  fallApart: "fallApart",
  liftAway: "liftAway",
  popOut: "popOut",
  flipOut: "flipOut",
  irisClose: "irisClose",
  wipeOut: "wipeOut",
  crtOff: "crtOff",
  dropOut: "dropOut",
  zoomThroughOut: "zoomThroughOut",
  swingShut: "swingShut",
};

export const MINIMIZE_ANIMATIONS = {
  taskbarShrink: "taskbarShrink",
  dockZoomShrink: "dockZoomShrink",
  magicLamp: "magicLamp",
  fadeToTaskbar: "fadeToTaskbar",
  instant: "instant",
  elasticStretch: "elasticStretch",
  spiralDown: "spiralDown",
  arcToTaskbar: "arcToTaskbar",
  foldAway: "foldAway",
  swooshBlur: "swooshBlur",
  blurToTaskbar: "blurToTaskbar",
};

export const RESTORE_ANIMATIONS = {
  fromTaskbar: "fromTaskbar",
  scaleCenter: "scaleCenter",
  fade: "fade",
  slideUp: "slideUp",
  instant: "instant",
  genieFromDock: "genieFromDock",
  springFromTaskbar: "springFromTaskbar",
  arcFromTaskbar: "arcFromTaskbar",
  unfold: "unfold",
  swooshIn: "swooshIn",
  blurIn: "blurIn",
};

const EASE = {
  out: "cubic-bezier(0.16,1,0.3,1)",
  outSoft: "cubic-bezier(0.33,1,0.68,1)",
  in: "cubic-bezier(0.32,0,0.67,0)",
  inOut: "cubic-bezier(0.65,0,0.35,1)",
  inOutSoft: "cubic-bezier(0.45,0,0.15,1)",
  inBack: "cubic-bezier(0.6,-0.28,0.74,0.05)",
  linear: "linear",
};

const PERSPECTIVE = 1400;
const IDENTITY_FILTER = "blur(0px) saturate(1)";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, f) => a + (b - a) * f;
const smooth = (t) => t * t * (3 - 2 * t);
const fmt = (n) => Number(n.toFixed(3));

function tf({
  x = 0,
  y = 0,
  rx = 0,
  ry = 0,
  r = 0,
  s = 1,
  sx = s,
  sy = s,
} = {}) {
  return `perspective(${PERSPECTIVE}px) translate(${fmt(x)}px, ${fmt(y)}px) rotateX(${fmt(rx)}deg) rotateY(${fmt(ry)}deg) rotate(${fmt(r)}deg) scale(${fmt(sx)}, ${fmt(sy)})`;
}

const supportsLinearEasing = (() => {
  try {
    return (
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timing-function", "linear(0, 1)")
    );
  } catch {
    return false;
  }
})();

const springCache = new Map();

function spring(bounce = 0.25, fallback = EASE.out) {
  if (!supportsLinearEasing) return fallback;
  const cached = springCache.get(bounce);
  if (cached) return cached;
  const zeta = clamp(1 - bounce, 0.05, 0.99);
  const omega = 6.5 / zeta;
  const omegaD = omega * Math.sqrt(1 - zeta * zeta);
  const samples = 64;
  const points = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const v =
      1 -
      Math.exp(-zeta * omega * t) *
        (Math.cos(omegaD * t) +
          ((zeta * omega) / omegaD) * Math.sin(omegaD * t));
    points.push(i === samples ? 1 : Number(v.toFixed(4)));
  }
  const easing = `linear(${points.join(", ")})`;
  springCache.set(bounce, easing);
  return easing;
}

const APP_ANIM_KEY = StorageKeys.windowAppAnimations;
const APP_ANIM_KINDS = ["open", "close", "minimize", "restore"];

function readAppOverrides() {
  try {
    const raw = os.storage.get(APP_ANIM_KEY);
    if (!raw) return {};
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function getAppOverride(win, kind) {
  const appId = win?.dataset?.appId;
  if (!appId) return null;
  const value = readAppOverrides()[appId]?.[kind];
  return value && value !== "default" ? value : null;
}

export function getAppAnimationOverrides() {
  return readAppOverrides();
}

export function setAppAnimationOverride(appId, entry) {
  if (!appId) return;
  const all = readAppOverrides();
  const clean = {};
  for (const kind of APP_ANIM_KINDS) {
    if (entry && entry[kind] && entry[kind] !== "default") {
      clean[kind] = entry[kind];
    }
  }
  if (Object.keys(clean).length) {
    all[appId] = clean;
  } else {
    delete all[appId];
  }
  os.storage.set(APP_ANIM_KEY, JSON.stringify(all));
}

export function removeAppAnimationOverride(appId) {
  setAppAnimationOverride(appId, null);
}

function getOpenAnim(win) {
  return (
    getAppOverride(win, "open") ||
    getRawSetting(
      StorageKeys.windowOpenAnimation,
      OPEN_ANIMATIONS.scaleFromSource,
    )
  );
}

function getCloseAnim(win) {
  return (
    getAppOverride(win, "close") ||
    getRawSetting(
      StorageKeys.windowCloseAnimation,
      CLOSE_ANIMATIONS.scaleDownCenter,
    )
  );
}

function getMinimizeAnim(win) {
  return (
    getAppOverride(win, "minimize") ||
    getRawSetting(
      StorageKeys.windowMinimizeAnimation,
      MINIMIZE_ANIMATIONS.taskbarShrink,
    )
  );
}

function getRestoreAnim(win) {
  return (
    getAppOverride(win, "restore") ||
    getRawSetting(
      StorageKeys.windowRestoreAnimation,
      RESTORE_ANIMATIONS.fromTaskbar,
    )
  );
}

function getAnimationSpeed() {
  const speed = getRawSetting(StorageKeys.windowAnimationSpeed, 1.0);
  let value;
  if (typeof speed === "number") {
    value = speed;
  } else {
    const num = Number(speed);
    if (!isNaN(num)) {
      value = num;
    } else {
      switch (speed) {
        case "slow":
          value = 2.0;
          break;
        case "fast":
          value = 0.65;
          break;
        case "very_fast":
          value = 0.35;
          break;
        case "normal":
        default:
          value = 1.0;
      }
    }
  }
  return value > 0 ? clamp(value, 0.15, 4) : 1;
}

function isClickBubbleEnabled() {
  return getRawSetting(StorageKeys.clickBubbleFeedback, "false") === "true";
}

function isPerformanceMode() {
  const mode = getRawSetting(StorageKeys.performanceMode, "high");
  return mode === "performance";
}

function prefersReducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function getTaskbarPosition() {
  const dock = $("#mac-dock");
  if (dock && dock.dataset.position) {
    const pos = dock.dataset.position;
    if (pos === "left" || pos === "right" || pos === "bottom") {
      return pos;
    }
  }

  const taskbar = $("#taskbar");
  if (!taskbar) return "bottom";

  if (taskbar.classList.contains("position-top")) return "top";
  if (taskbar.classList.contains("position-bottom")) return "bottom";
  if (taskbar.classList.contains("position-left")) return "left";
  if (taskbar.classList.contains("position-right")) return "right";

  return "bottom";
}

function getDockItemRect(win) {
  const dock = $("#mac-dock");
  if (!dock) return null;
  const byWin = dock.querySelector(`.dock-item[data-win-id="${win.id}"]`);
  if (byWin) return byWin.getBoundingClientRect();
  const appId = win.dataset?.appId;
  if (appId) {
    const byApp = dock.querySelector(`.dock-item[data-app-id="${appId}"]`);
    if (byApp) return byApp.getBoundingClientRect();
  }
  return null;
}

function getWinRadius(win) {
  const value = parseFloat(getComputedStyle(win).borderTopLeftRadius);
  return Number.isFinite(value) ? value : 0;
}

function getTarget(win, scaleOverride = null) {
  const winRect = win.getBoundingClientRect();
  if (!winRect.width || !winRect.height) return null;
  const previewTarget = win._waPreviewTarget || null;
  const dockRect = previewTarget ? null : getDockItemRect(win);
  const tbItem = previewTarget || dockRect ? null : $(`#taskbar-${win.id}`);
  const rect = previewTarget
    ? previewTarget.getBoundingClientRect()
    : dockRect || (tbItem ? tbItem.getBoundingClientRect() : null);
  if (!rect || (!rect.width && !rect.height)) return null;

  const pos = win._waPreviewPos || getTaskbarPosition();
  const vertical = pos === "bottom" || pos === "top";
  const dx = rect.left + rect.width / 2 - (winRect.left + winRect.width / 2);
  const dy = rect.top + rect.height / 2 - (winRect.top + winRect.height / 2);
  const dist = Math.hypot(dx, dy) || 1;
  const ts =
    scaleOverride ??
    clamp(
      Math.sqrt((rect.width * rect.height) / (winRect.width * winRect.height)),
      0.04,
      0.22,
    );
  const lift = { bottom: [0, -1], top: [0, 1], left: [1, 0], right: [-1, 0] }[
    pos
  ] || [0, -1];

  return {
    winRect,
    rect,
    pos,
    vertical,
    dx,
    dy,
    dist,
    ts,
    ux: dx / dist,
    uy: dy / dist,
    px: -dy / dist,
    py: dx / dist,
    lx: lift[0],
    ly: lift[1],
    arcH: clamp(dist * 0.16, 24, 110),
    tilt: dx >= 0 ? 5 : -5,
    foldSign: pos === "bottom" || pos === "right" ? 1 : -1,
  };
}

function genieClipPath(winRect, targetRect, pos, t) {
  const W = winRect.width || 1;
  const H = winRect.height || 1;
  const M = 13;
  const dockX = clamp(
    (targetRect.left + targetRect.width / 2 - winRect.left) / W,
    0,
    1,
  );
  const dockY = clamp(
    (targetRect.top + targetRect.height / 2 - winRect.top) / H,
    0,
    1,
  );
  const pts = [];
  if (pos === "left" || pos === "right") {
    const leadLeft = pos === "left";
    const right = [];
    const left = [];
    for (let i = 0; i < M; i++) {
      const yf = i / (M - 1);
      const d = Math.abs(yf - dockY);
      const shape = 1 - 0.35 * d;
      const lag = Math.min(1, t * shape);
      const y = lerp(yf * 100, 50, t);
      left.push([lerp(0, 50, leadLeft ? t : lag), y]);
      right.push([lerp(100, 50, leadLeft ? lag : t), y]);
    }
    for (let i = 0; i < M; i++) pts.push(right[i]);
    for (let i = M - 1; i >= 0; i--) pts.push(left[i]);
  } else {
    const leadTop = pos === "top";
    const top = [];
    const bot = [];
    for (let i = 0; i < M; i++) {
      const xf = i / (M - 1);
      const d = Math.abs(xf - dockX);
      const shape = 1 - 0.35 * d;
      const lag = Math.min(1, t * shape);
      const x = lerp(xf * 100, 50, t);
      top.push([x, lerp(0, 50, leadTop ? t : lag)]);
      bot.push([x, lerp(100, 50, leadTop ? lag : t)]);
    }
    for (let i = 0; i < M; i++) pts.push(top[i]);
    for (let i = M - 1; i >= 0; i--) pts.push(bot[i]);
  }
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`;
}

function dockState(shape, k, c) {
  const x = c.dx * k;
  const y = c.dy * k;
  const s = lerp(1, c.ts, k);
  const bell = Math.sin(Math.PI * k);
  const fade = 1 - smooth(clamp((k - 0.45) / 0.55, 0, 1));

  switch (shape) {
    case "arc": {
      const lift = c.arcH * bell;
      return {
        opacity: fade,
        transform: tf({
          x: x + c.lx * lift,
          y: y + c.ly * lift,
          r: c.tilt * bell,
          s,
        }),
      };
    }
    case "elastic": {
      const pre = k < 0.2 ? Math.sin((Math.PI * k) / 0.2) * 0.07 : 0;
      const base = s * (1 + pre);
      const stretch = bell * 0.24;
      const along = base * (1 + stretch);
      const across = base * (1 - stretch * 0.5);
      return {
        opacity: fade,
        transform: tf({
          x,
          y,
          sx: c.vertical ? across : along,
          sy: c.vertical ? along : across,
        }),
      };
    }
    case "spiral": {
      const lat = c.dist * 0.1 * bell;
      return {
        opacity: fade,
        transform: tf({
          x: x + c.px * lat,
          y: y + c.py * lat,
          r: 300 * k,
          s,
        }),
      };
    }
    case "swoosh": {
      const along = s * (1 + 0.2 * bell);
      const across = s * (1 - 0.1 * bell);
      return {
        opacity: fade,
        filter: `blur(${fmt(7 * bell)}px)`,
        transform: tf({
          x,
          y,
          sx: c.vertical ? across : along,
          sy: c.vertical ? along : across,
        }),
      };
    }
    case "blur":
      return {
        opacity: 1 - smooth(clamp((k - 0.25) / 0.75, 0, 1)),
        filter: `blur(${fmt(14 * k)}px)`,
        transform: tf({ x, y, s }),
      };
    case "fold": {
      const angle = 64 * k * c.foldSign;
      return {
        opacity: fade,
        filter: `brightness(${fmt(1 - 0.35 * k)})`,
        transform: tf({
          x,
          y,
          rx: c.vertical ? angle : 0,
          ry: c.vertical ? 0 : -angle,
          s,
        }),
      };
    }
    case "genie": {
      const t = 1 - Math.pow(1 - k, 2.2);
      const sx = Math.max(0.002, 1 - Math.pow(k, 1.6));
      const sy = Math.max(0.002, 1 - Math.pow(k, 1.15));
      return {
        opacity: 1 - smooth(clamp((k - 0.8) / 0.2, 0, 1)),
        transform: tf({ x, y, sx, sy }),
        clipPath: genieClipPath(c.winRect, c.rect, c.pos, t),
      };
    }
    default:
      return { opacity: fade, transform: tf({ x, y, s }) };
  }
}

function dockFrames(shape, c, reverse) {
  const N = shape === "genie" ? 18 : 14;
  const frames = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const k = reverse ? 1 - u : u;
    frames.push({ offset: u, ...dockState(shape, k, c) });
  }
  return frames;
}

function reveal(from, to, fadeAt = 0.3) {
  return [
    { offset: 0, opacity: 0, ...from },
    { offset: fadeAt, opacity: 1 },
    { offset: 1, opacity: 1, ...to },
  ];
}

function conceal(from, to, fadeFrom = 0.4) {
  return [
    { offset: 0, opacity: 1, ...from },
    { offset: fadeFrom, opacity: 1 },
    { offset: 1, opacity: 0, ...to },
  ];
}

const fadeInFrames = () => [{ opacity: 0 }, { opacity: 1 }];
const fadeOutFrames = () => [{ opacity: 1 }, { opacity: 0 }];

const S = (frames, duration, easing, origin = null) => ({
  frames,
  duration,
  easing,
  origin,
});

const fullClip = (r) => `inset(-120px round ${r}px)`;

function dockOr(shape, win, reverse, fallback, duration, easing, scale = null) {
  const c = getTarget(win, scale);
  if (!c) return fallback();
  return S(dockFrames(shape, c, reverse), duration, easing);
}

function openSpec(anim, win) {
  const R = getWinRadius(win);
  const rest = { transform: tf() };

  switch (anim) {
    case OPEN_ANIMATIONS.instant:
      return null;
    case OPEN_ANIMATIONS.fade:
      return S(fadeInFrames(), 220, EASE.outSoft);
    case OPEN_ANIMATIONS.scaleCenter:
      return S(
        reveal({ transform: tf({ s: 0.9 }) }, rest, 0.35),
        300,
        spring(0.18),
      );
    case OPEN_ANIMATIONS.scaleFromSource:
      return dockOr(
        "shrink",
        win,
        true,
        () =>
          S(
            reveal({ transform: tf({ s: 0.9 }) }, rest, 0.35),
            300,
            spring(0.18),
          ),
        400,
        spring(0.12),
      );
    case OPEN_ANIMATIONS.slideUp:
      return S(reveal({ transform: tf({ y: 36 }) }, rest, 0.4), 340, EASE.out);
    case OPEN_ANIMATIONS.slideLeft:
      return S(reveal({ transform: tf({ x: 36 }) }, rest, 0.4), 340, EASE.out);
    case OPEN_ANIMATIONS.slideRight:
      return S(
        reveal({ transform: tf({ x: -36 }) }, rest, 0.4),
        340,
        EASE.out,
      );
    case OPEN_ANIMATIONS.glassBlurin:
      return S(
        reveal(
          {
            transform: tf({ s: 0.96 }),
            filter: "blur(16px) saturate(1.4)",
          },
          { transform: tf(), filter: IDENTITY_FILTER },
          0.5,
        ),
        400,
        EASE.out,
      );
    case OPEN_ANIMATIONS.elasticBounce:
      return S(
        reveal({ transform: tf({ s: 0.55 }) }, rest, 0.2),
        640,
        spring(0.55),
      );
    case OPEN_ANIMATIONS.blurReveal:
      return S(
        [
          {
            offset: 0,
            opacity: 0,
            filter: "blur(28px)",
            transform: tf({ s: 0.7 }),
          },
          { offset: 0.4, opacity: 1 },
          { offset: 0.8, filter: "blur(0px)" },
          { offset: 1, opacity: 1, filter: "blur(0px)", transform: tf() },
        ],
        500,
        EASE.out,
      );
    case OPEN_ANIMATIONS.perspective3D:
      return S(
        reveal(
          { transform: tf({ rx: -24, ry: -14, y: 30, s: 0.84 }) },
          rest,
          0.3,
        ),
        580,
        spring(0.2),
      );
    case OPEN_ANIMATIONS.cornerUnfold:
      return S(
        reveal({ transform: tf({ r: -16, s: 0.2 }) }, rest, 0.35),
        500,
        spring(0.25),
        "0% 0%",
      );
    case OPEN_ANIMATIONS.slideInGrowth:
      return S(
        reveal({ transform: tf({ ry: -22, sx: 0.25, sy: 0.94 }) }, rest, 0.3),
        520,
        spring(0.2),
        "0% 50%",
      );
    case OPEN_ANIMATIONS.springPop:
      return S(
        reveal({ transform: tf({ s: 0.78 }) }, rest, 0.2),
        540,
        spring(0.4),
      );
    case OPEN_ANIMATIONS.dropIn:
      return S(
        reveal({ transform: tf({ y: -72, rx: -5, s: 1.04 }) }, rest, 0.22),
        660,
        spring(0.38),
      );
    case OPEN_ANIMATIONS.flipIn:
      return S(
        reveal({ transform: tf({ rx: 72, y: 18, s: 0.92 }) }, rest, 0.3),
        580,
        spring(0.26),
        "50% 100%",
      );
    case OPEN_ANIMATIONS.doorSwing:
      return S(
        reveal({ transform: tf({ ry: -82, s: 0.96 }) }, rest, 0.25),
        640,
        spring(0.3),
        "0% 50%",
      );
    case OPEN_ANIMATIONS.irisReveal:
      return S(
        [
          {
            offset: 0,
            opacity: 0,
            clipPath: "circle(0% at 50% 50%)",
            transform: tf({ s: 0.94 }),
          },
          { offset: 0.08, opacity: 1 },
          { offset: 0.75, clipPath: "circle(78% at 50% 50%)" },
          {
            offset: 1,
            opacity: 1,
            clipPath: "circle(160% at 50% 50%)",
            transform: tf(),
          },
        ],
        620,
        "cubic-bezier(0.22,1,0.36,1)",
      );
    case OPEN_ANIMATIONS.wipeReveal:
      return S(
        reveal(
          {
            transform: tf({ x: -18 }),
            clipPath: `inset(0px 100% 0px 0px round ${R}px)`,
          },
          { transform: tf(), clipPath: fullClip(R) },
          0.12,
        ),
        540,
        EASE.out,
      );
    case OPEN_ANIMATIONS.crtOn:
      return S(
        [
          {
            offset: 0,
            opacity: 0,
            transform: tf({ sx: 0.35, sy: 0.004 }),
            filter: "brightness(4)",
            easing: EASE.out,
          },
          {
            offset: 0.3,
            opacity: 1,
            transform: tf({ sx: 1, sy: 0.004 }),
            filter: "brightness(3)",
            easing: EASE.out,
          },
          {
            offset: 1,
            opacity: 1,
            transform: tf(),
            filter: "brightness(1)",
          },
        ],
        540,
        EASE.linear,
      );
    case OPEN_ANIMATIONS.riseBlur:
      return S(
        reveal(
          { transform: tf({ y: 44, s: 0.97 }), filter: "blur(10px)" },
          { transform: tf(), filter: "blur(0px)" },
          0.4,
        ),
        480,
        EASE.out,
      );
    case OPEN_ANIMATIONS.zoomThrough:
      return S(
        reveal(
          { transform: tf({ s: 1.32 }), filter: "blur(14px)" },
          { transform: tf(), filter: "blur(0px)" },
          0.35,
        ),
        500,
        EASE.out,
      );
    default:
      return S(fadeInFrames(), 220, EASE.outSoft);
  }
}

function restoreSpec(anim, win) {
  const rest = { transform: tf() };
  const centered = () =>
    S(reveal({ transform: tf({ s: 0.9 }) }, rest, 0.35), 300, spring(0.18));

  switch (anim) {
    case RESTORE_ANIMATIONS.instant:
      return null;
    case RESTORE_ANIMATIONS.fromTaskbar:
      return dockOr("shrink", win, true, centered, 380, EASE.out);
    case RESTORE_ANIMATIONS.scaleCenter:
      return S(
        reveal({ transform: tf({ s: 0.88 }) }, rest, 0.35),
        300,
        spring(0.15),
      );
    case RESTORE_ANIMATIONS.fade:
      return S(fadeInFrames(), 200, EASE.outSoft);
    case RESTORE_ANIMATIONS.slideUp:
      return S(reveal({ transform: tf({ y: 36 }) }, rest, 0.4), 340, EASE.out);
    case RESTORE_ANIMATIONS.genieFromDock:
      return dockOr(
        "genie",
        win,
        true,
        centered,
        520,
        "cubic-bezier(0.2,0,0.1,1)",
      );
    case RESTORE_ANIMATIONS.springFromTaskbar:
      return dockOr("shrink", win, true, centered, 580, spring(0.32));
    case RESTORE_ANIMATIONS.arcFromTaskbar:
      return dockOr("arc", win, true, centered, 500, EASE.out);
    case RESTORE_ANIMATIONS.unfold:
      return dockOr("fold", win, true, centered, 460, EASE.out);
    case RESTORE_ANIMATIONS.swooshIn:
      return dockOr("swoosh", win, true, centered, 420, EASE.out);
    case RESTORE_ANIMATIONS.blurIn:
      return dockOr("blur", win, true, centered, 440, EASE.out);
    default:
      return S(fadeInFrames(), 200, EASE.outSoft);
  }
}

function minimizeSpec(anim, win) {
  const rest = { transform: tf() };
  const fallback = () =>
    S(
      conceal(rest, { transform: tf({ y: 28, s: 0.94 }) }, 0.3),
      260,
      EASE.in,
    );

  switch (anim) {
    case MINIMIZE_ANIMATIONS.instant:
      return null;
    case MINIMIZE_ANIMATIONS.taskbarShrink:
      return dockOr("shrink", win, false, fallback, 340, EASE.inOutSoft);
    case MINIMIZE_ANIMATIONS.dockZoomShrink:
      return dockOr("shrink", win, false, fallback, 320, EASE.inOut, 0.05);
    case MINIMIZE_ANIMATIONS.magicLamp:
      return dockOr(
        "genie",
        win,
        false,
        fallback,
        500,
        "cubic-bezier(0.5,0,0.25,1)",
      );
    case MINIMIZE_ANIMATIONS.fadeToTaskbar: {
      const c = getTarget(win);
      const ox = c ? c.ux * 28 : 0;
      const oy = c ? c.uy * 28 : 20;
      return S(
        [
          { opacity: 1, transform: tf() },
          { opacity: 0, transform: tf({ x: ox, y: oy, s: 0.96 }) },
        ],
        240,
        EASE.in,
      );
    }
    case MINIMIZE_ANIMATIONS.elasticStretch:
      return dockOr("elastic", win, false, fallback, 540, EASE.inBack);
    case MINIMIZE_ANIMATIONS.spiralDown:
      return dockOr("spiral", win, false, fallback, 580, EASE.inOut);
    case MINIMIZE_ANIMATIONS.arcToTaskbar:
      return dockOr(
        "arc",
        win,
        false,
        fallback,
        480,
        "cubic-bezier(0.4,0,0.2,1)",
      );
    case MINIMIZE_ANIMATIONS.foldAway:
      return dockOr("fold", win, false, fallback, 420, EASE.inOut);
    case MINIMIZE_ANIMATIONS.swooshBlur:
      return dockOr("swoosh", win, false, fallback, 380, EASE.inOut);
    case MINIMIZE_ANIMATIONS.blurToTaskbar:
      return dockOr("blur", win, false, fallback, 360, EASE.inOut);
    default:
      return S(fadeOutFrames(), 200, EASE.in);
  }
}

function closeSpec(anim, win) {
  const R = getWinRadius(win);
  const rest = { transform: tf() };
  const centered = () =>
    S(conceal(rest, { transform: tf({ s: 0.9 }) }, 0.2), 200, EASE.in);

  switch (anim) {
    case CLOSE_ANIMATIONS.instant:
      return null;
    case CLOSE_ANIMATIONS.scaleDownCenter:
      return centered();
    case CLOSE_ANIMATIONS.scaleToOrigin:
      return dockOr("shrink", win, false, centered, 300, EASE.inOutSoft);
    case CLOSE_ANIMATIONS.zoomToDock:
      return dockOr("shrink", win, false, centered, 320, EASE.inOut, 0.05);
    case CLOSE_ANIMATIONS.fadeOut:
      return S(fadeOutFrames(), 180, "cubic-bezier(0.4,0,0.6,1)");
    case CLOSE_ANIMATIONS.slideDown:
      return S(
        conceal(rest, { transform: tf({ y: 40 }) }, 0.3),
        240,
        EASE.in,
      );
    case CLOSE_ANIMATIONS.burn:
      return S(
        [
          {
            offset: 0,
            opacity: 1,
            filter:
              "brightness(1) contrast(1) saturate(1) hue-rotate(0deg) blur(0px)",
            clipPath: `inset(0px 0px 0px 0px round ${R}px)`,
          },
          {
            offset: 0.35,
            opacity: 0.95,
            filter:
              "brightness(2.2) contrast(1.3) saturate(1.8) hue-rotate(12deg) blur(1px)",
            clipPath: `inset(0px 0px 8% 0px round ${R}px)`,
          },
          {
            offset: 1,
            opacity: 0,
            filter:
              "brightness(5) contrast(2) saturate(3) hue-rotate(28deg) blur(6px)",
            clipPath: `inset(0px 0px 100% 0px round ${R}px)`,
          },
        ],
        560,
        "cubic-bezier(0.4,0,0.7,1)",
      );
    case CLOSE_ANIMATIONS.shrinkToPoint:
      return S(
        conceal(rest, { transform: tf({ s: 0.001 }) }, 0.5),
        320,
        EASE.inBack,
      );
    case CLOSE_ANIMATIONS.dissolveBlur:
      return S(
        conceal(
          { transform: tf(), filter: "blur(0px)" },
          { transform: tf({ s: 1.04 }), filter: "blur(22px)" },
          0.3,
        ),
        340,
        EASE.in,
      );
    case CLOSE_ANIMATIONS.liftAway:
      return S(
        conceal(
          { transform: tf(), filter: "blur(0px)" },
          { transform: tf({ s: 1.07 }), filter: "blur(6px)" },
          0.25,
        ),
        280,
        EASE.in,
      );
    case CLOSE_ANIMATIONS.popOut:
      return S(
        [
          {
            offset: 0,
            opacity: 1,
            transform: tf(),
            easing: EASE.out,
          },
          {
            offset: 0.3,
            opacity: 1,
            transform: tf({ s: 1.045 }),
            easing: EASE.in,
          },
          { offset: 1, opacity: 0, transform: tf({ s: 0.8 }) },
        ],
        320,
        EASE.linear,
      );
    case CLOSE_ANIMATIONS.flipOut:
      return S(
        conceal(rest, { transform: tf({ rx: 68, y: 14, s: 0.92 }) }, 0.5),
        360,
        EASE.in,
        "50% 100%",
      );
    case CLOSE_ANIMATIONS.irisClose:
      return S(
        [
          {
            offset: 0,
            opacity: 1,
            clipPath: "circle(160% at 50% 50%)",
            transform: tf(),
          },
          { offset: 0.25, clipPath: "circle(78% at 50% 50%)" },
          { offset: 0.96, opacity: 1 },
          {
            offset: 1,
            opacity: 0,
            clipPath: "circle(0% at 50% 50%)",
            transform: tf({ s: 0.94 }),
          },
        ],
        460,
        EASE.inOut,
      );
    case CLOSE_ANIMATIONS.wipeOut:
      return S(
        [
          {
            offset: 0,
            opacity: 1,
            clipPath: fullClip(R),
            transform: tf(),
          },
          { offset: 0.9, opacity: 1 },
          {
            offset: 1,
            opacity: 0,
            clipPath: `inset(0px 0px 0px 100% round ${R}px)`,
            transform: tf({ x: 18 }),
          },
        ],
        400,
        EASE.in,
      );
    case CLOSE_ANIMATIONS.crtOff:
      return S(
        [
          {
            offset: 0,
            opacity: 1,
            transform: tf(),
            filter: "brightness(1)",
            easing: EASE.in,
          },
          {
            offset: 0.4,
            opacity: 1,
            transform: tf({ sx: 1, sy: 0.004 }),
            filter: "brightness(3)",
            easing: EASE.in,
          },
          {
            offset: 0.85,
            opacity: 1,
            transform: tf({ sx: 0.25, sy: 0.004 }),
            filter: "brightness(4)",
            easing: EASE.in,
          },
          {
            offset: 1,
            opacity: 0,
            transform: tf({ sx: 0.002, sy: 0.004 }),
            filter: "brightness(4)",
          },
        ],
        440,
        EASE.linear,
      );
    case CLOSE_ANIMATIONS.dropOut:
      return S(
        conceal(rest, { transform: tf({ y: 140, r: 5, s: 0.94 }) }, 0.4),
        360,
        EASE.in,
      );
    case CLOSE_ANIMATIONS.zoomThroughOut:
      return S(
        conceal(
          { transform: tf(), filter: "blur(0px)" },
          { transform: tf({ s: 0.72 }), filter: "blur(12px)" },
          0.25,
        ),
        340,
        EASE.in,
      );
    case CLOSE_ANIMATIONS.swingShut:
      return S(
        conceal(rest, { transform: tf({ ry: -80, s: 0.95 }) }, 0.45),
        400,
        EASE.in,
        "0% 50%",
      );
    default:
      return S(fadeOutFrames(), 180, "cubic-bezier(0.4,0,0.6,1)");
  }
}

function buildSpec(mode, win, isRestoring) {
  if (prefersReducedMotion()) {
    const instantName =
      mode === "open"
        ? isRestoring
          ? getRestoreAnim(win)
          : getOpenAnim(win)
        : mode === "minimize"
          ? getMinimizeAnim(win)
          : getCloseAnim(win);
    if (instantName === "instant") return null;
    return mode === "open"
      ? S(fadeInFrames(), 140, EASE.outSoft)
      : S(fadeOutFrames(), 120, EASE.in);
  }
  if (mode === "open") {
    return isRestoring
      ? restoreSpec(getRestoreAnim(win), win)
      : openSpec(getOpenAnim(win), win);
  }
  if (mode === "minimize") return minimizeSpec(getMinimizeAnim(win), win);
  return closeSpec(getCloseAnim(win), win);
}

function captureCurrentVisual(win) {
  const cs = getComputedStyle(win);
  return {
    transform: cs.transform,
    opacity: cs.opacity,
    filter: cs.filter,
    clipPath: cs.clipPath,
  };
}

function findRunning(win) {
  return win
    .getAnimations()
    .find((a) => a.id === "window-state" && a.playState === "running");
}

function cancelWindowAnimations(win) {
  win.getAnimations().forEach((a) => {
    const isCss =
      (typeof CSSTransition !== "undefined" && a instanceof CSSTransition) ||
      (typeof CSSAnimation !== "undefined" && a instanceof CSSAnimation);
    if (!isCss) a.cancel();
  });
}

function releaseWindow(win, resetPointer = false) {
  win.style.willChange = "";
  if (win._waOrigin) {
    win.style.transformOrigin = "";
    win._waOrigin = false;
  }
  if (resetPointer && win._waLocked) {
    win.style.pointerEvents = "";
    win._waLocked = false;
  }
}

function prepareWindow(win, spec, lockPointer) {
  win.style.willChange = "transform, opacity";
  if (spec.origin) {
    win.style.transformOrigin = spec.origin;
    win._waOrigin = true;
  }
  if (lockPointer) {
    win.style.pointerEvents = "none";
    win._waLocked = true;
  }
}

function interruptSpec(win, mode, from) {
  if (mode === "open") {
    return S(
      [
        from,
        { opacity: "1", transform: "none", filter: "none", clipPath: "none" },
      ],
      240,
      EASE.out,
    );
  }
  const c = getTarget(win);
  const to = c
    ? { ...dockState("shrink", 1, c), filter: "none", clipPath: "none" }
    : {
        opacity: "0",
        transform: "none",
        filter: "none",
        clipPath: "none",
      };
  return S([from, to], 240, EASE.in);
}

function playWindowAnimation(
  win,
  { mode, isRestoring = false, onDone = null },
) {
  const token = ++animToken;
  win._lastAnimToken = token;

  if (mode === "open" && win.style.display === "none") win.style.display = "";

  const running = findRunning(win);
  const from = running ? captureCurrentVisual(win) : null;

  cancelWindowAnimations(win);
  releaseWindow(win, mode === "open");

  const spec = from
    ? interruptSpec(win, mode, from)
    : buildSpec(mode, win, isRestoring);

  if (!spec) {
    if (mode !== "open") onDone?.();
    return;
  }

  prepareWindow(win, spec, mode !== "open");

  const animation = win.animate(spec.frames, {
    duration: Math.max(60, spec.duration * getAnimationSpeed()),
    easing: spec.easing,
    fill: "forwards",
  });
  animation.id = "window-state";

  animation.onfinish = () => {
    if (mode === "open") {
      animation.cancel();
      releaseWindow(win, true);
    } else {
      releaseWindow(win, false);
      onDone?.();
    }
  };
}

export function animateWindowOpen(win, isRestoring = false) {
  if (isPerformanceMode()) return;

  if (
    win.id &&
    (win.id.startsWith("browser-app-") || win.id.startsWith("scramjet-window-"))
  ) {
    win.getAnimations().forEach((animation) => {
      if (animation.id === "window-state") animation.cancel();
    });
    win.style.pointerEvents = "";
    win.style.opacity = "";
    win.style.transform = "";
    win.style.filter = "";
    win.style.clipPath = "";
    win.style.borderRadius = "";
    if (win.style.display === "none") win.style.display = "";
    return;
  }

  const wm = os.windowManager;
  const isSessionRestoring =
    wm && wm.appRestorationService && wm.appRestorationService.isRestoring;

  if (isSessionRestoring) return;

  const restoring = isRestoring || isSessionRestoring;

  playWindowAnimation(win, { mode: "open", isRestoring: restoring });
}

export function restoreWindowAnimated(win) {
  if (!win) return;
  playSfx(SystemSfx.RESTORE);
  const token = ++animToken;
  win._lastAnimToken = token;
  requestAnimationFrame(() => {
    if (win._lastAnimToken !== token) return;
    animateWindowOpen(win, true);
  });
}

export function animateWindowMinimize(win, onDone) {
  if (isPerformanceMode()) {
    onDone?.();
    return;
  }
  playWindowAnimation(win, { mode: "minimize", onDone });
}

export function animateWindowClose(win, onDone) {
  if (isPerformanceMode()) {
    onDone?.();
    return;
  }

  let finished = false;
  const finishOnce = () => {
    if (finished) return;
    finished = true;
    releaseWindow(win, false);
    onDone?.();
  };

  const selected = getCloseAnim(win);

  if (selected === CLOSE_ANIMATIONS.fallApart && !prefersReducedMotion()) {
    win.style.pointerEvents = "none";
    playFallApartAnimation(win, onDone, getAnimationSpeed());
    return;
  }

  win._lastAnimToken = ++animToken;

  const running = findRunning(win);
  const from = running ? captureCurrentVisual(win) : null;

  cancelWindowAnimations(win);
  releaseWindow(win, false);
  win.style.pointerEvents = "none";
  win._waLocked = true;

  const spec = buildSpec("close", win, false);
  if (!spec) {
    finishOnce();
    return;
  }

  if (from && spec.frames[0]) {
    spec.frames[0] = {
      ...spec.frames[0],
      opacity: from.opacity,
      transform: from.transform,
    };
  }

  prepareWindow(win, spec, false);

  const duration = Math.max(60, spec.duration * getAnimationSpeed());
  const animation = win.animate(spec.frames, {
    duration,
    easing: spec.easing,
    fill: "forwards",
  });
  animation.id = "window-close";
  animation.onfinish = finishOnce;
  animation.oncancel = finishOnce;
  setTimeout(finishOnce, duration + 200);
}

const FLIP_MIN_DELTA = 2;
let lastViewportResize = 0;
let flipGuardsInstalled = false;

export function isWindowInteracting(win) {
  const body = document.body;
  return (
    win.classList.contains("dragging") ||
    body.classList.contains("is-dragging") ||
    body.classList.contains("is-resizing")
  );
}

function readLayoutRect(win) {
  return {
    left: win.offsetLeft,
    top: win.offsetTop,
    width: win.offsetWidth,
    height: win.offsetHeight,
  };
}

function rectChanged(a, b) {
  return (
    Math.abs(a.left - b.left) > FLIP_MIN_DELTA ||
    Math.abs(a.top - b.top) > FLIP_MIN_DELTA ||
    Math.abs(a.width - b.width) > FLIP_MIN_DELTA ||
    Math.abs(a.height - b.height) > FLIP_MIN_DELTA
  );
}

function canFlip(win) {
  if (isPerformanceMode() || prefersReducedMotion()) return false;
  if (!win.isConnected || win.style.display === "none" || !win.offsetWidth) {
    return false;
  }
  return !win
    .getAnimations()
    .some(
      (a) =>
        (a.id === "window-state" || a.id === "window-close") &&
        a.playState === "running",
    );
}

function visualRectFrom(win, base) {
  const running = win
    .getAnimations()
    .find((a) => a.id === "window-flip" && a.playState === "running");
  if (!running) return base;
  const m = new DOMMatrix(getComputedStyle(win).transform);
  return {
    left: base.left + m.e,
    top: base.top + m.f,
    width: base.width * m.a,
    height: base.height * m.d,
  };
}

function cancelFlips(win) {
  win.getAnimations().forEach((a) => {
    if (a.id === "window-flip") a.cancel();
  });
}

function playFlip(win, from, to) {
  if (!from.width || !from.height || !to.width || !to.height) return;
  cancelFlips(win);
  releaseWindow(win, false);
  win._flipSkipUntil = performance.now() + 60;

  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const distance =
    Math.hypot(dx, dy) + Math.hypot(from.width - to.width, from.height - to.height);
  const duration = clamp(220 + distance * 0.25, 240, 420) * getAnimationSpeed();

  win.style.transformOrigin = "0px 0px";
  win._waOrigin = true;
  win.style.willChange = "transform";

  const animation = win.animate(
    [
      {
        transform: `translate(${fmt(dx)}px, ${fmt(dy)}px) scale(${fmt(sx)}, ${fmt(sy)})`,
      },
      { transform: "translate(0px, 0px) scale(1, 1)" },
    ],
    { duration: Math.max(60, duration), easing: EASE.out },
  );
  animation.id = "window-flip";
  animation.onfinish = () => {
    releaseWindow(win, false);
  };
}

export function animateWindowRectChange(win, mutate) {
  if (!win) return mutate?.();
  const eligible = canFlip(win);
  const before = eligible ? visualRectFrom(win, readLayoutRect(win)) : null;
  win._flipSkipUntil = performance.now() + 80;
  const result = mutate?.();
  const after = readLayoutRect(win);
  win._flipLast = after;
  if (before && rectChanged(before, after)) playFlip(win, before, after);
  return result;
}

function installFlipGuards() {
  if (flipGuardsInstalled) return;
  flipGuardsInstalled = true;
  window.addEventListener(
    "resize",
    () => {
      lastViewportResize = performance.now();
    },
    { passive: true },
  );
  document.addEventListener(
    "pointerup",
    () => {
      requestAnimationFrame(() => {
        document.querySelectorAll(".window").forEach((w) => {
          if (w._flipObserver && w._flipLast === null && !isWindowInteracting(w)) {
            w._flipLast = readLayoutRect(w);
          }
        });
      });
    },
    true,
  );
}

function onGeometryMutation(win) {
  const t = performance.now();
  if (win._flipSkipUntil && t < win._flipSkipUntil) {
    win._flipLast = readLayoutRect(win);
    return;
  }
  if (isWindowInteracting(win)) {
    win._flipLast = null;
    return;
  }
  const now = readLayoutRect(win);
  const last = win._flipLast;
  win._flipLast = now;
  if (!last || !last.width || !last.height || !now.width || !now.height) return;
  if (t < win._flipReadyAt) return;
  if (!rectChanged(last, now)) return;
  const burst = t - (win._flipGeoAt || 0) < 90;
  win._flipGeoAt = t;
  if (burst) {
    cancelFlips(win);
    releaseWindow(win, false);
    return;
  }
  if (t - lastViewportResize < 250 || !canFlip(win)) return;
  playFlip(win, visualRectFrom(win, last), now);
}

export function watchWindowGeometry(win) {
  if (!win || win._flipObserver) return;
  installFlipGuards();
  win._flipLast = null;
  win._flipReadyAt = performance.now() + 500;
  const observer = new MutationObserver(() => onGeometryMutation(win));
  observer.observe(win, {
    attributes: true,
    attributeFilter: ["style", "class"],
  });
  win._flipObserver = observer;
  requestAnimationFrame(() => {
    if (win._flipLast === null && !isWindowInteracting(win)) {
      win._flipLast = readLayoutRect(win);
    }
  });
}

export function previewWindowAnimation(
  el,
  kind,
  anim,
  { targetEl = null, pos = "bottom", speed = 1, reset = true } = {},
) {
  return new Promise((resolve) => {
    if (!el) {
      resolve();
      return;
    }
    el.getAnimations().forEach((a) => a.cancel());
    releaseWindow(el, false);
    el.style.visibility = "";
    el._waPreviewTarget = targetEl;
    el._waPreviewPos = pos;

    const builders = {
      open: openSpec,
      restore: restoreSpec,
      minimize: minimizeSpec,
      close: closeSpec,
    };
    const spec = builders[kind] ? builders[kind](anim, el) : null;
    const exiting = kind === "minimize" || kind === "close";

    if (!spec) {
      if (exiting) {
        el.style.visibility = "hidden";
        setTimeout(() => {
          if (reset) el.style.visibility = "";
          resolve();
        }, 420);
      } else {
        resolve();
      }
      return;
    }

    prepareWindow(el, spec, false);
    const animation = el.animate(spec.frames, {
      duration: Math.max(60, spec.duration * (speed > 0 ? speed : 1)),
      easing: spec.easing,
      fill: "forwards",
    });
    animation.id = "window-preview";
    animation.oncancel = () => resolve();
    animation.onfinish = () => {
      releaseWindow(el, false);
      if (!exiting) {
        animation.cancel();
        return;
      }
      setTimeout(
        () => {
          if (reset) animation.cancel();
          resolve();
        },
        reset ? 420 : 0,
      );
    };
  });
}

export function animateWindowShake(win) {
  if (!win || isPerformanceMode() || prefersReducedMotion()) return;
  win.getAnimations().forEach((a) => {
    if (a.id === "window-shake") a.cancel();
  });
  const animation = win.animate(
    [
      { transform: "translateX(0px)" },
      { transform: "translateX(-10px)", offset: 0.14 },
      { transform: "translateX(9px)", offset: 0.3 },
      { transform: "translateX(-7px)", offset: 0.46 },
      { transform: "translateX(5px)", offset: 0.62 },
      { transform: "translateX(-3px)", offset: 0.78 },
      { transform: "translateX(1px)", offset: 0.9 },
      { transform: "translateX(0px)" },
    ],
    {
      duration: 460 * getAnimationSpeed(),
      easing: EASE.outSoft,
      composite: "add",
    },
  );
  animation.id = "window-shake";
}

export function animateWindowAttention(win) {
  if (!win || isPerformanceMode() || prefersReducedMotion()) return;
  win.getAnimations().forEach((a) => {
    if (a.id === "window-attention") a.cancel();
  });
  const animation = win.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.028)", offset: 0.35 },
      { transform: "scale(0.992)", offset: 0.7 },
      { transform: "scale(1)" },
    ],
    {
      duration: 520 * getAnimationSpeed(),
      easing: spring(0.35),
      composite: "add",
    },
  );
  animation.id = "window-attention";
}

export function applyFocusGlow(win) {
  if (isPerformanceMode() || prefersReducedMotion()) return;
  if (win.focusTid) clearTimeout(win.focusTid);
  win.classList.remove("wa-focus-glow");
  void win.offsetWidth;
  win.classList.add("wa-focus-glow");
  win.focusTid = setTimeout(() => {
    win.classList.remove("wa-focus-glow");
    win.focusTid = null;
  }, 700);
}

export function applyZDepthLift(win, active) {
  if (active) {
    win.classList.add("wa-z-lift");
  } else {
    win.classList.remove("wa-z-lift");
  }
}

let activeRipples = 0;

export function initClickBubble() {
  Promise.resolve().then(() => {
    if (!isClickBubbleEnabled()) return;
    document.removeEventListener("pointerdown", handleClickBubble);
    document.addEventListener("pointerdown", handleClickBubble, {
      passive: true,
    });
  });
}

export function destroyClickBubble() {
  document.removeEventListener("pointerdown", handleClickBubble);
}

function handleClickBubble(e) {
  if (!isClickBubbleEnabled() || prefersReducedMotion()) return;
  if (activeRipples >= 8) return;
  activeRipples++;
  const ripple = createElement("div");
  ripple.className = "wa-ripple";
  ripple.style.left = `${e.clientX}px`;
  ripple.style.top = `${e.clientY}px`;
  document.body.appendChild(ripple);
  setTimeout(() => {
    ripple.remove();
    activeRipples = Math.max(0, activeRipples - 1);
  }, 720);
}

export function applyAnimationSettings(settings) {
  if (settings.openAnimation)
    os.storage.set(StorageKeys.windowOpenAnimation, settings.openAnimation);
  if (settings.closeAnimation) {
    os.storage.set(StorageKeys.windowCloseAnimation, settings.closeAnimation);
  }
  if (settings.minimizeAnimation)
    os.storage.set(
      StorageKeys.windowMinimizeAnimation,
      settings.minimizeAnimation,
    );
  if (settings.restoreAnimation)
    os.storage.set(
      StorageKeys.windowRestoreAnimation,
      settings.restoreAnimation,
    );
  if (settings.animationSpeed)
    os.storage.set(StorageKeys.windowAnimationSpeed, settings.animationSpeed);
  if (typeof settings.clickBubble === "boolean") {
    os.storage.set(
      StorageKeys.clickBubbleFeedback,
      String(settings.clickBubble),
    );
    if (settings.clickBubble) {
      initClickBubble();
    } else {
      destroyClickBubble();
    }
  }
}

function getWobbleSpringK() {
  return getRawSetting(StorageKeys.wobbleSpringK, 170);
}

function getWobbleDamping() {
  return getRawSetting(StorageKeys.wobbleDamping, 15);
}

function getWobbleMass() {
  return getRawSetting(StorageKeys.wobbleMass, 1.0);
}

function getWobbleDragLag() {
  return getRawSetting(StorageKeys.wobbleDragLag, 0.55);
}

function getWobbleCoupleK() {
  return getRawSetting(StorageKeys.wobbleCoupleK, 90);
}

function readWobbleParams() {
  const num = (v, d) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };
  return {
    k: num(getWobbleSpringK(), 170),
    c: num(getWobbleDamping(), 15),
    m: Math.max(0.1, num(getWobbleMass(), 1)),
    lag: num(getWobbleDragLag(), 0.55),
    couple: num(getWobbleCoupleK(), 90),
  };
}

const WOBBLE_STEP = 1 / 180;

const wobbleMap = new WeakMap();



function anchors(w, h) {
  return [
    { ax: 0, ay: 0 },
    { ax: w / 3, ay: 0 },
    { ax: (2 * w) / 3, ay: 0 },
    { ax: w, ay: 0 },
    { ax: w, ay: h / 3 },
    { ax: w, ay: (2 * h) / 3 },
    { ax: w, ay: h },
    { ax: (2 * w) / 3, ay: h },
    { ax: w / 3, ay: h },
    { ax: 0, ay: h },
    { ax: 0, ay: (2 * h) / 3 },
    { ax: 0, ay: h / 3 },
  ];
}

function smoothClosedPath(pts) {
  const n = pts.length;
  const at = (i) => pts[((i % n) + n) % n];
  const px = (v) => v.toFixed(2);

  let d = `M ${px(at(0).x)} ${px(at(0).y)} `;
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);

    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;

    d += `C ${px(c1x)} ${px(c1y)}, ${px(c2x)} ${px(c2y)}, ${px(p2.x)} ${px(p2.y)} `;
  }
  return `${d}Z`;
}

function buildClipPath(pts) {
  return `path('${smoothClosedPath(pts)}')`;
}

function clampPoint(pt, maxD) {
  pt.x = clamp(pt.x, pt.anchorX - maxD, pt.anchorX + maxD);
  pt.y = clamp(pt.y, pt.anchorY - maxD, pt.anchorY + maxD);
}

export function wobbleStart(win) {
  if (isPerformanceMode() || prefersReducedMotion()) return;
  if (getRawSetting(StorageKeys.wobblyWindows, "false") !== "true") return;

  wobbleCancel(win);

  const rect = win.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;

  const anc = anchors(w, h);
  const points = anc.map(({ ax, ay }) => ({
    x: ax,
    y: ay,
    vx: 0,
    vy: 0,
    anchorX: ax,
    anchorY: ay,
  }));

  const state = {
    points,
    rafId: null,
    dragging: true,
    lastTime: null,
    winW: w,
    winH: h,
    params: readWobbleParams(),
    acc: new Float64Array(points.length * 2),
  };

  wobbleMap.set(win, state);
  wobbleRaf(win);
}

export function wobbleMove(win, vx, vy) {
  const state = wobbleMap.get(win);
  if (!state) return;

  state.winW = win.offsetWidth || state.winW;
  state.winH = win.offsetHeight || state.winH;

  const anc = anchors(state.winW, state.winH);
  const lag = state.params.lag;
  const maxD = Math.min(state.winW, state.winH) * 0.3;

  state.points.forEach((pt, i) => {
    pt.anchorX = anc[i].ax;
    pt.anchorY = anc[i].ay;

    const grabFalloff = 1 - 0.55 * (pt.anchorY / state.winH);
    pt.x += vx * lag * grabFalloff;
    pt.y += vy * lag * grabFalloff;
    pt.vx += vx * lag * 0.5 * grabFalloff;
    pt.vy += vy * lag * 0.5 * grabFalloff;
    clampPoint(pt, maxD);
  });
}

export function wobbleEnd(win) {
  const state = wobbleMap.get(win);
  if (!state) return;
  state.dragging = false;
}

export function wobbleCancel(win) {
  const state = wobbleMap.get(win);
  if (state?.rafId) cancelAnimationFrame(state.rafId);
  wobbleMap.delete(win);
  win.style.clipPath = "";
}

function wobbleRaf(win) {
  const state = wobbleMap.get(win);
  if (!state) return;

  const tick = (now) => {
    const s = wobbleMap.get(win);
    if (!s) return;

    const frameDt = s.lastTime
      ? Math.min((now - s.lastTime) / 1000, 0.05)
      : 1 / 60;
    s.lastTime = now;

    const { k, c, m, couple } = s.params;
    const pts = s.points;
    const n = pts.length;
    const acc = s.acc;
    const maxD = Math.min(s.winW, s.winH) * 0.3;
    const steps = Math.max(1, Math.ceil(frameDt / WOBBLE_STEP));
    const h = frameDt / steps;

    for (let step = 0; step < steps; step++) {
      for (let i = 0; i < n; i++) {
        const pt = pts[i];
        const prev = pts[(i - 1 + n) % n];
        const next = pts[(i + 1) % n];

        const ex = pt.x - pt.anchorX;
        const ey = pt.y - pt.anchorY;
        const px = prev.x - prev.anchorX;
        const py = prev.y - prev.anchorY;
        const nx = next.x - next.anchorX;
        const ny = next.y - next.anchorY;

        acc[i * 2] = (-k * ex - c * pt.vx + couple * (px + nx - 2 * ex)) / m;
        acc[i * 2 + 1] =
          (-k * ey - c * pt.vy + couple * (py + ny - 2 * ey)) / m;
      }
      for (let i = 0; i < n; i++) {
        const pt = pts[i];
        pt.vx += acc[i * 2] * h;
        pt.vy += acc[i * 2 + 1] * h;
        pt.x += pt.vx * h;
        pt.y += pt.vy * h;
        clampPoint(pt, maxD);
      }
    }

    let settled = true;
    for (let i = 0; i < n; i++) {
      const pt = pts[i];
      if (
        Math.abs(pt.x - pt.anchorX) > 0.3 ||
        Math.abs(pt.y - pt.anchorY) > 0.3 ||
        Math.abs(pt.vx) > 0.3 ||
        Math.abs(pt.vy) > 0.3
      ) {
        settled = false;
        break;
      }
    }

    if (settled && !s.dragging) {
      win.style.clipPath = "";
      wobbleMap.delete(win);
      return;
    }

    win.style.clipPath = buildClipPath(pts);
    s.rafId = requestAnimationFrame(tick);
  };

  state.rafId = requestAnimationFrame(tick);
}