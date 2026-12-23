import {
  $,
  createElement,
  setText,
  toggleClass,
} from "../../shared/domUtils.js";
import { getCelebratedYear, msUntilNewYear } from "./schedule.js";
import "./countdown.css";

const DROP_MS = 60000;
const FINAL_MS = 10000;
const BALL_TOP = 70;
const BALL_BOTTOM = 190;
const FACETS = ["silver", "white", "cyan", "gold-light", "violet"];

const range = (count, build) =>
  Array.from({ length: count }, (entry, index) => build(index)).join("");

const pad = (value) => String(value).padStart(2, "0");

export function formatCountdown(milliseconds) {
  const seconds = Math.max(1, Math.ceil(milliseconds / 1000));
  if (seconds <= FINAL_MS / 1000) return String(seconds);
  const days = Math.floor(seconds / 86400);
  const hours = pad(Math.floor((seconds % 86400) / 3600));
  const minutes = pad(Math.floor((seconds % 3600) / 60));
  if (days > 0) return `${days}d ${hours}:${minutes}`;
  return `${hours}:${minutes}:${pad(seconds % 60)}`;
}

function getBallHeight(remaining) {
  const progress = 1 - Math.min(remaining, DROP_MS) / DROP_MS;
  return BALL_TOP + progress * (BALL_BOTTOM - BALL_TOP);
}

function bulbArt() {
  const positions = [];
  for (let x = 20; x <= 200; x += 15) positions.push([x, 262]);
  for (let y = 277; y <= 337; y += 15) positions.push([208, y]);
  for (let x = 200; x >= 20; x -= 15) positions.push([x, 352]);
  for (let y = 337; y >= 277; y -= 15) positions.push([12, y]);
  return positions
    .map(
      ([x, y], index) =>
        `<g class="nye-tower-bulb" style="animation-delay:${((index % 6) * -0.3).toFixed(1)}s"><circle class="nye-tower-bulb-glow" cx="${x}" cy="${y}" r="5"/><circle class="nye-tower-bulb-core" cx="${x}" cy="${y}" r="2.1"/></g>`,
    )
    .join("");
}

function ballArt() {
  const facets = range(64, (index) => {
    const row = Math.floor(index / 8);
    const x = -28 + (index % 8) * 8 + (row % 2) * 4;
    const y = -26 + row * 7;
    const color = FACETS[(index * 7 + row) % FACETS.length];
    const twinkle = index % 4 === 0 ? " nye-tower-twinkle" : "";
    return `<path class="nye-tower-facet nye-tower-facet-${color}${twinkle}" style="animation-delay:${((index % 7) * -0.4).toFixed(1)}s" d="M${x} ${y - 7}l4 7-4 7-4-7z"/>`;
  });
  return `<g class="nye-tower-ball"><g class="nye-tower-rays">${range(12, (index) => `<path transform="rotate(${index * 30})" d="M0 0L-7-88H7z"/>`)}</g><circle class="nye-tower-halo" r="52" fill="url(#nye-tower-halo)"/><circle class="nye-tower-ball-base" r="24"/><g clip-path="url(#nye-tower-clip)">${facets}<circle r="24" fill="url(#nye-tower-shade)"/></g><circle class="nye-tower-ball-rim" r="24"/><path class="nye-tower-shine" d="M-15-9Q-10-18 0-19Q-9-13-12-5z"/></g>`;
}

function bodyArt() {
  const windows = range(42, (index) =>
    index % 5 === 3
      ? ""
      : `<rect class="nye-tower-window" x="${66 + (index % 6) * 16}" y="${372 + Math.floor(index / 6) * 18}" width="8" height="10" rx="1"/>`,
  );
  const ribs = range(7, (index) => `M${62 + index * 16} 362V500`);
  return `<path class="nye-tower-side" d="M32 500V382L45 362H175L188 382V500zM52 250L65 232H155L168 250V362H52z"/><path class="nye-tower-front" d="M45 500V362H175V500zM65 362V215H155V362z"/><path class="nye-tower-front" d="M78 215V203H142V215zM92 203V194H128V203z"/><path class="nye-tower-rib" d="${ribs}M80 215V262M95 215V262M125 215V262M140 215V262"/>${windows}<path class="nye-tower-edge" d="M45 500V362H175V500M65 262V215H155V262M78 215V203H142V215M92 203V194H128V203"/>`;
}

function towerArt() {
  const rings = range(
    5,
    (index) =>
      `<ellipse class="nye-tower-ring" cx="110" cy="${66 + index * 28}" rx="7" ry="2"/>`,
  );
  return `<svg viewBox="0 0 220 500" aria-hidden="true"><defs><clipPath id="nye-tower-clip"><circle r="24"/></clipPath><radialGradient id="nye-tower-halo"><stop offset=".3" stop-color="var(--nye-cyan)" stop-opacity=".75"/><stop offset="1" stop-color="var(--nye-violet)" stop-opacity="0"/></radialGradient><radialGradient id="nye-tower-shade" cx=".35" cy=".3" r=".8"><stop offset=".45" stop-color="var(--nye-ink)" stop-opacity="0"/><stop offset="1" stop-color="var(--nye-ink)" stop-opacity=".6"/></radialGradient></defs>${bodyArt()}<path class="nye-tower-mast" d="M107 194V40H113V194z"/>${rings}<path class="nye-tower-star" d="M110 8l4 11 12 .5-9.500 7.500 3.500 11.500-10-6.500-10 6.500 3.500-11.500L94 19.500l12-.5z"/><rect class="nye-tower-screen" x="12" y="262" width="196" height="90" rx="6"/><rect class="nye-tower-inner" x="21" y="271" width="178" height="72" rx="3"/>${bulbArt()}<text class="nye-tower-label" x="110" y="289" text-anchor="middle"></text><text class="nye-tower-count" x="110" y="331" text-anchor="middle"></text>${ballArt()}</svg>`;
}

export function mountCountdown(layer) {
  const root = createElement("div", {
    className: "nye-tower-root nye-still",
    html: towerArt(),
  });
  layer.append(root);
  const ball = $(".nye-tower-ball", root);
  const label = $(".nye-tower-label", root);
  const count = $(".nye-tower-count", root);
  let timer = 0;

  const update = () => {
    const remaining = msUntilNewYear();
    const isCelebrating = remaining === 0;
    const isFinal = !isCelebrating && remaining <= FINAL_MS;
    const year = getCelebratedYear();
    setText(
      label,
      isCelebrating ? "HAPPY NEW YEAR" : isFinal ? "" : `UNTIL ${year}`,
    );
    setText(count, isCelebrating ? String(year) : formatCountdown(remaining));
    toggleClass(root, "nye-tower-celebrate", isCelebrating);
    toggleClass(root, "nye-tower-final", isFinal);
    ball.setAttribute(
      "transform",
      `translate(110 ${getBallHeight(remaining).toFixed(1)})`,
    );
    timer = setTimeout(update, 1000 - (Date.now() % 1000));
  };
  update();

  return {
    setMotion(enabled) {
      toggleClass(root, "nye-still", !enabled);
    },
    destroy() {
      clearTimeout(timer);
      root.remove();
    },
  };
}
