import { $, createElement, toggleClass } from "../../shared/domUtils.js";
import "./taskbarConfetti.css";

const COLORS = ["gold", "rose", "cyan", "violet", "lime", "silver"];
const DRIFT_HEIGHT = 22;
const PIECE_SPACING = 5;
const MOUND_WIDTH = 260;
const FALLING_COUNT = 10;
const SHAPES = [
  "M-3 -1.8H3V1.8H-3Z",
  "M-2.2 0A2.2 2.2 0 1 0 2.2 0A2.2 2.2 0 1 0 -2.2 0Z",
  "M0 -3L2.8 2.2H-2.8Z",
  "M0 -3.6L1 -1L3.6 0L1 1L0 3.6L-1 1L-3.6 0L-1 -1Z",
  "M-5 -1Q-2.5 -4 0 -1T5 -1V1Q2.5 4 0 1T-5 1Z",
];

const createRandom = (start) => {
  let seed = start;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};

const pick = (random, list) => list[Math.floor(random() * list.length)];

function pieceArt(random, x, index) {
  const mound = Math.sin(((x % MOUND_WIDTH) / MOUND_WIDTH) * Math.PI) ** 2;
  const pile = 4 + mound * 12;
  const y = DRIFT_HEIGHT - 2 - random() * pile;
  const isGlint = index % 9 === 0;
  const delay = isGlint
    ? ` style="animation-delay:${(-random() * 3).toFixed(1)}s"`
    : "";
  return `<path class="nye-confetti-piece nye-confetti-${pick(random, COLORS)}${isGlint ? " nye-confetti-glint" : ""}"${delay} transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(random() * 360)})" d="${pick(random, SHAPES)}"/>`;
}

function driftArt(width, random) {
  let pieces = "";
  const count = Math.ceil(width / PIECE_SPACING);
  for (let index = 0; index < count; index += 1)
    pieces += pieceArt(random, index * PIECE_SPACING + random() * 5, index);
  for (let x = 90; x < width; x += 220)
    pieces += `<path class="nye-confetti-streamer nye-confetti-${pick(random, COLORS)}" d="M${x} 14c12 2 12 9 2 9s-6 8 3 8 8 7 0 7"/>`;
  return `<svg class="nye-confetti-drift" viewBox="0 0 ${width} ${DRIFT_HEIGHT}" width="${width}" height="${DRIFT_HEIGHT}" aria-hidden="true">${pieces}</svg>`;
}

function fallingArt(random) {
  return Array.from({ length: FALLING_COUNT }, (entry, index) => {
    const sway = Math.round(random() * 90 - 45);
    return `<i class="nye-confetti-faller nye-confetti-fall-${COLORS[index % COLORS.length]}" style="left:${(random() * 100).toFixed(1)}%;--nye-sway:${sway}px;animation-delay:${(-random() * 12).toFixed(1)}s"></i>`;
  }).join("");
}

export function mountTaskbarConfetti(layer) {
  const root = createElement("div", {
    className: "nye-confetti-root nye-still",
  });
  layer.append(root);
  const taskbar = $("#taskbar");
  let resizeTimer = 0;
  let width = 0;

  const rebuild = () => {
    const nextWidth = layer.clientWidth;
    if (nextWidth <= 0 || Math.abs(nextWidth - width) <= 8) return;
    width = nextWidth;
    const random = createRandom(16807);
    root.innerHTML = driftArt(width, random) + fallingArt(random);
  };
  const updatePosition = () => {
    const isElsewhere = [
      "position-top",
      "position-left",
      "position-right",
    ].some((position) => taskbar?.classList.contains(position));
    toggleClass(root, "nye-confetti-hidden", isElsewhere);
  };
  const resizeObserver = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 150);
  });
  const positionObserver = new MutationObserver(updatePosition);
  resizeObserver.observe(layer);
  if (taskbar)
    positionObserver.observe(taskbar, {
      attributes: true,
      attributeFilter: ["class"],
    });
  rebuild();
  updatePosition();

  return {
    setMotion(enabled) {
      toggleClass(root, "nye-still", !enabled);
    },
    destroy() {
      clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      positionObserver.disconnect();
      root.remove();
    },
  };
}
