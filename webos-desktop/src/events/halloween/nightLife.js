import { createElement, toggleClass } from "../../shared/domUtils.js";
import {
  createBatSprite,
  createFogSprite,
  createGhostSprite,
  makeRandom,
  resolveColor,
} from "./nightSprites.js";
import "./nightLife.css";

const FRAME_INTERVAL = 1000 / 30;
const TURN = Math.PI * 2;
const POSE_COUNT = 5;
const FOG_COUNT = 7;
const GHOST_COUNT = 3;
const EMBER_COUNT = 14;
const SCATTER_RADIUS = 130;
const BURST_SIZE = 12;

const readPalette = () => {
  const styles = getComputedStyle(document.documentElement);
  const read = (name) => resolveColor(styles.getPropertyValue(name).trim());
  return {
    ink: read("--hween-ink"),
    violet: read("--hween-violet"),
    ghost: read("--hween-ghost"),
    mist: read("--hween-mist"),
    ember: read("--hween-pumpkin-light"),
  };
};

const range = (count, build) =>
  Array.from({ length: count }, (entry, index) => build(index));

const createNight = (area, random) => {
  const makeBat = (index) => ({
    x: random() * area.width,
    y: random() * area.height * 0.55,
    vx: 0,
    vy: 0,
    phase: random() * TURN,
    flap: 7 + random() * 4,
    size: 14 + random() * 22,
    flock: index % 2,
    burst: false,
  });
  const makeBurstBat = (index) => ({
    ...makeBat(index),
    x: area.width * (0.62 + random() * 0.1),
    y: area.height * 0.72,
    vx: (random() - 0.6) * 260,
    vy: -90 - random() * 90,
    burst: true,
  });
  const makeGhost = (index) => ({
    x: area.width * (0.18 + index * 0.27),
    y: area.height * (0.3 + index * 0.14),
    phase: random() * TURN,
    size: 46 + random() * 28,
    period: 9000 + random() * 6000,
    drift: 40 + random() * 50,
  });
  const makeEmber = () => ({
    x: random() * area.width,
    y: area.height * (0.68 + random() * 0.32),
    phase: random() * TURN,
    speed: 8 + random() * 15,
    size: 1.2 + random() * 2.2,
  });
  return { makeBat, makeBurstBat, makeGhost, makeEmber };
};

export function mountNightLife(layer) {
  const root = createElement("div", {
    className: "hween-night-life hween-still",
  });
  const canvas = createElement("canvas", {
    className: "hween-night-canvas",
    attributes: { "aria-hidden": "true" },
  });
  root.append(canvas);
  layer.append(root);

  const context = canvas.getContext("2d", { alpha: true });
  const palette = readPalette();
  const batSprites = range(POSE_COUNT, (pose) =>
    createBatSprite(pose, palette.ink, palette.violet),
  );
  const ghostSprite = createGhostSprite(palette.ghost, palette.ink);
  const fogSprites = range(FOG_COUNT, (index) =>
    createFogSprite(palette.mist, index),
  );
  const random = makeRandom(786433);
  const area = { width: 1, height: 1, left: 0, top: 0 };
  const pointer = { x: -10000, y: -10000 };
  const night = createNight(area, random);

  let bats = [];
  let ghosts = [];
  let embers = [];
  let frameId = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let burstAt = 6000;
  let motion = false;
  let destroyed = false;

  const drawFog = () => {
    fogSprites.forEach((sprite, index) => {
      const span = area.width + 720;
      const travel =
        elapsed * (0.008 + index * 0.0015) + (index * span) / FOG_COUNT;
      context.globalAlpha = 0.12 + (index % 4) * 0.03;
      context.drawImage(
        sprite,
        (travel % span) - 540,
        area.height * (0.78 + (index % 3) * 0.06) - 90,
        540,
        180,
      );
    });
  };

  const drawGhosts = () => {
    for (const ghost of ghosts) {
      const cycle =
        ((elapsed + ghost.phase * 1500) % ghost.period) / ghost.period;
      const fade = Math.min(1, cycle * 5, (1 - cycle) * 5);
      const x =
        ghost.x + Math.sin(elapsed * 0.00021 + ghost.phase) * ghost.drift;
      const y = ghost.y + Math.sin(elapsed * 0.0009 + ghost.phase) * 16;
      context.globalAlpha = (motion ? fade : 1) * 0.6;
      context.drawImage(
        ghostSprite,
        x - ghost.size / 2,
        y - ghost.size * 0.65,
        ghost.size,
        ghost.size * 1.3,
      );
    }
  };

  const drawEmbers = (delta) => {
    context.fillStyle = palette.ember;
    for (const ember of embers) {
      ember.y -= (ember.speed * delta) / 1000;
      ember.x += Math.sin(elapsed * 0.001 + ember.phase) * delta * 0.008;
      if (ember.y < area.height * 0.62) {
        ember.y = area.height * (0.85 + random() * 0.15);
        ember.x = random() * area.width;
      }
      context.globalAlpha =
        0.45 + Math.sin(elapsed * 0.002 + ember.phase) * 0.3;
      context.beginPath();
      context.arc(ember.x, ember.y, ember.size, 0, TURN);
      context.fill();
    }
  };

  const steerBat = (bat, delta) => {
    const heading = bat.flock ? -1 : 1;
    const lane = area.height * (bat.flock ? 0.2 : 0.38);
    const targetX =
      heading * (55 + Math.sin(elapsed * 0.0007 + bat.phase) * 40);
    const targetY =
      (lane - bat.y) * 0.25 + Math.sin(elapsed * 0.0013 + bat.phase * 3) * 55;
    const blend = Math.min(1, delta * 0.002);
    bat.vx += (targetX - bat.vx) * blend;
    bat.vy += (targetY - bat.vy) * blend;
    const awayX = bat.x - pointer.x;
    const awayY = bat.y - pointer.y;
    const distance = Math.hypot(awayX, awayY);
    if (distance === 0 || distance >= SCATTER_RADIUS) return;
    const push = (1 - distance / SCATTER_RADIUS) * delta * 1.6;
    bat.vx += (awayX / distance) * push;
    bat.vy += (awayY / distance) * push;
  };

  const moveBat = (bat, delta) => {
    if (!bat.burst) steerBat(bat, delta);
    bat.x += (bat.vx * delta) / 1000;
    bat.y += (bat.vy * delta) / 1000;
    if (bat.burst) return;
    if (bat.x < -50) bat.x = area.width + 40;
    if (bat.x > area.width + 50) bat.x = -40;
    bat.y = Math.max(20, Math.min(area.height * 0.62, bat.y));
  };

  const drawBats = (delta) => {
    context.globalAlpha = 0.9;
    for (const bat of bats) {
      if (delta > 0) moveBat(bat, delta);
      const pose =
        Math.floor(elapsed * 0.001 * bat.flap + bat.phase) % POSE_COUNT;
      context.drawImage(
        batSprites[pose],
        bat.x - bat.size,
        bat.y - bat.size / 2,
        bat.size * 2,
        bat.size,
      );
    }
    bats = bats.filter((bat) => !bat.burst || bat.y > -40);
  };

  const releaseBurst = () => {
    if (elapsed < burstAt) return;
    burstAt = elapsed + 25000 + random() * 20000;
    bats.push(...range(BURST_SIZE, night.makeBurstBat));
  };

  const drawFrame = (delta) => {
    elapsed += delta;
    if (delta > 0) releaseBurst();
    context.clearRect(0, 0, area.width, area.height);
    drawFog();
    drawGhosts();
    drawEmbers(delta);
    drawBats(delta);
    context.globalAlpha = 1;
  };

  const resize = () => {
    const bounds = layer.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;
    const scaleX = bounds.width / area.width;
    const scaleY = bounds.height / area.height;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    Object.assign(area, {
      width: bounds.width,
      height: bounds.height,
      left: bounds.left,
      top: bounds.top,
    });
    canvas.width = Math.round(area.width * ratio);
    canvas.height = Math.round(area.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const item of [...bats, ...ghosts, ...embers]) {
      item.x *= scaleX;
      item.y *= scaleY;
    }
    if (bats.length === 0) {
      const isLight =
        area.width < 520 || (navigator.hardwareConcurrency || 8) <= 4;
      bats = range(isLight ? 8 : 16, night.makeBat);
      ghosts = range(GHOST_COUNT, night.makeGhost);
      embers = range(EMBER_COUNT, night.makeEmber);
    }
    drawFrame(0);
  };

  const tick = (time) => {
    if (!motion || destroyed) return;
    frameId = requestAnimationFrame(tick);
    if (lastFrame && time - lastFrame < FRAME_INTERVAL - 2) return;
    const delta = lastFrame ? Math.min(60, time - lastFrame) : FRAME_INTERVAL;
    lastFrame = time;
    drawFrame(delta);
  };

  const onPointerMove = (event) => {
    pointer.x = event.clientX - area.left;
    pointer.y = event.clientY - area.top;
  };

  const observer = new ResizeObserver(resize);
  observer.observe(layer);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  resize();

  return {
    setMotion(enabled) {
      if (destroyed || motion === enabled) return;
      motion = enabled;
      toggleClass(root, "hween-still", !enabled);
      cancelAnimationFrame(frameId);
      lastFrame = 0;
      if (enabled) frameId = requestAnimationFrame(tick);
      else drawFrame(0);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      root.remove();
    },
  };
}
