import { createElement, toggleClass } from "../../shared/domUtils.js";
import { watchWallpaperClicks } from "../wallpaperPointer.js";
import { STILL_BURSTS, createBurst, createPops } from "./fireworkBursts.js";
import { msUntilNewYear, watchMidnight } from "./schedule.js";
import "./fireworks.css";

const COLORS = ["gold", "rose", "cyan", "violet", "lime", "white"];
const FRAME_MS = 24;
const ROCKET_SECONDS = 1.1;
const FLASH_SECONDS = 0.22;
const FINALE_MS = 75000;
const WELCOME_MS = 10000;
const FINAL_MINUTE_MS = 60000;
const SPRITE_SIZE = 32;

const pickColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

function createSprite(color) {
  const sprite = createElement("canvas");
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const drawing = sprite.getContext("2d");
  const middle = SPRITE_SIZE / 2;
  const glow = drawing.createRadialGradient(
    middle,
    middle,
    0,
    middle,
    middle,
    middle,
  );
  glow.addColorStop(0, color);
  glow.addColorStop(0.25, color);
  glow.addColorStop(1, `${color}00`);
  drawing.fillStyle = glow;
  drawing.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return sprite;
}

function readInks() {
  const styles = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    COLORS.map((name) => {
      const color = styles.getPropertyValue(`--nye-${name}`).trim();
      return [name, { color, sprite: createSprite(color) }];
    }),
  );
}

function advanceSpark(spark, seconds) {
  const slow = Math.exp(-spark.drag * seconds);
  spark.vx *= slow;
  spark.vy = spark.vy * slow + spark.gravity * seconds;
  spark.x += spark.vx * seconds;
  spark.y += spark.vy * seconds;
  spark.age += seconds;
}

export function mountFireworks(layer) {
  const root = createElement("div", { className: "nye-fireworks nye-still" });
  const canvas = createElement("canvas", {
    className: "nye-fireworks-canvas",
    attributes: { "aria-hidden": "true" },
  });
  root.append(canvas);
  layer.append(root);

  const context = canvas.getContext("2d");
  const inks = readInks();
  const area = { width: 0, height: 0, scale: 1 };
  const show = { finaleEnd: 0, welcomeEnd: 0, nextLaunch: 0 };
  let rockets = [];
  let sparks = [];
  let flashes = [];
  let motion = false;
  let frameId = 0;
  let lastFrame = 0;

  const getLimit = () =>
    area.width < 520 || (navigator.hardwareConcurrency || 8) <= 4 ? 450 : 900;

  const addSparks = (x, y, burst) => {
    const room = getLimit() - sparks.length;
    burst.slice(0, Math.max(0, room)).forEach((spark) => {
      sparks.push({
        x,
        y,
        age: 0,
        ...spark,
        vx: spark.vx * area.scale,
        vy: spark.vy * area.scale,
      });
    });
  };

  const launch = (
    x = area.width * (0.1 + Math.random() * 0.8),
    y = area.height * (0.12 + Math.random() * 0.33),
  ) => {
    if (sparks.length + rockets.length * 60 > getLimit()) return;
    rockets.push({
      fromX: x + (Math.random() - 0.5) * area.width * 0.12,
      fromY: area.height * 0.96,
      toX: x,
      toY: y,
      age: 0,
      color: pickColor(),
    });
  };

  const drawGlow = (color, x, y, size, alpha) => {
    context.globalAlpha = Math.max(0, Math.min(1, alpha));
    context.drawImage(
      inks[color].sprite,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
  };

  const drawSpark = (spark) => {
    const fade = 1 - spark.age / spark.life;
    const twinkle = fade < 0.4 ? 0.55 + Math.random() * 0.45 : 1;
    const reach = 0.05 * (spark.trail || 1);
    context.globalAlpha = Math.max(0, fade * twinkle * 0.7);
    context.strokeStyle = inks[spark.color].color;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(spark.x - spark.vx * reach, spark.y - spark.vy * reach);
    context.lineTo(spark.x, spark.y);
    context.stroke();
    drawGlow(spark.color, spark.x, spark.y, spark.size, fade * twinkle * 1.3);
  };

  const updateRocket = (rocket, seconds) => {
    rocket.age += seconds;
    const progress = Math.min(1, rocket.age / ROCKET_SECONDS);
    const rise = 1 - (1 - progress) ** 2;
    const x = rocket.fromX + (rocket.toX - rocket.fromX) * rise;
    const y = rocket.fromY + (rocket.toY - rocket.fromY) * rise;
    drawGlow("gold", x, y, 16, 0.9);
    if (sparks.length < getLimit())
      sparks.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 24,
        vy: 40 + Math.random() * 40,
        age: 0,
        life: 0.45,
        gravity: 40,
        drag: 1,
        size: 5,
        color: "gold",
      });
    if (progress < 1) return true;
    flashes.push({ x, y, age: 0, color: rocket.color });
    addSparks(x, y, createBurst(rocket.color));
    return false;
  };

  const updateSparks = (seconds) => {
    const popped = [];
    sparks.forEach((spark) => {
      advanceSpark(spark, seconds);
      if (spark.age < spark.life) drawSpark(spark);
      else if (spark.isCrackling) popped.push(spark);
    });
    sparks = sparks.filter((spark) => spark.age < spark.life);
    popped.forEach((spark) => addSparks(spark.x, spark.y, createPops(spark)));
  };

  const updateFlashes = (seconds) => {
    flashes.forEach((flash) => {
      flash.age += seconds;
      const fade = 1 - flash.age / FLASH_SECONDS;
      drawGlow("white", flash.x, flash.y, 190 * area.scale, fade * 0.7);
      drawGlow(flash.color, flash.x, flash.y, 420 * area.scale, fade * 0.35);
    });
    flashes = flashes.filter((flash) => flash.age < FLASH_SECONDS);
  };

  const launchOnSchedule = (now) => {
    if (now < show.nextLaunch) return;
    const isFinale = now < show.finaleEnd;
    const remaining = msUntilNewYear();
    const isFinalMinute = remaining > 0 && remaining < FINAL_MINUTE_MS;
    const count = isFinale ? 3 + Math.floor(Math.random() * 3) : 1;
    for (let index = 0; index < count; index += 1) launch();
    if (isFinale || now < show.welcomeEnd) show.nextLaunch = now + 600;
    else
      show.nextLaunch =
        now + (isFinalMinute ? 1000 : 1800 + Math.random() * 2200);
  };

  const clearCanvas = () => {
    context.globalAlpha = 1;
    context.clearRect(0, 0, area.width, area.height);
  };

  const drawStill = () => {
    clearCanvas();
    context.globalCompositeOperation = "lighter";
    STILL_BURSTS.forEach((burst) => {
      sparks = [];
      addSparks(area.width * burst.x, area.height * burst.y, burst.create());
      sparks.forEach((spark) => {
        for (let step = 0; step < 14; step += 1) advanceSpark(spark, 0.04);
        drawSpark(spark);
      });
    });
    sparks = [];
    context.globalCompositeOperation = "source-over";
  };

  const tick = (now) => {
    if (!motion) return;
    frameId = requestAnimationFrame(tick);
    if (now - lastFrame < FRAME_MS) return;
    const seconds = lastFrame ? Math.min(50, now - lastFrame) / 1000 : 0;
    lastFrame = now;
    clearCanvas();
    context.globalCompositeOperation = "lighter";
    launchOnSchedule(now);
    rockets = rockets.filter((rocket) => updateRocket(rocket, seconds));
    updateSparks(seconds);
    updateFlashes(seconds);
    context.globalCompositeOperation = "source-over";
  };

  const resize = () => {
    const bounds = layer.getBoundingClientRect();
    if (bounds.width < 1 || bounds.height < 1) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    area.width = bounds.width;
    area.height = bounds.height;
    area.scale = Math.max(0.55, Math.min(1.4, bounds.height / 850));
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!motion) drawStill();
  };

  const startFinale = () => {
    const now = performance.now();
    show.finaleEnd = now + FINALE_MS;
    show.nextLaunch = now + 600;
    rockets = [];
    if (!motion) return;
    for (let index = 0; index < 7; index += 1)
      launch(
        area.width * (0.08 + index * 0.14),
        area.height * (0.16 + Math.abs(index - 3) * 0.05),
      );
  };

  const observer = new ResizeObserver(resize);
  observer.observe(layer);
  const stopMidnight = watchMidnight(startFinale);
  const stopClicks = watchWallpaperClicks(layer, (x, y) => {
    if (motion)
      launch(x, Math.max(area.height * 0.08, Math.min(area.height * 0.7, y)));
  });
  if (msUntilNewYear() === 0) show.welcomeEnd = performance.now() + WELCOME_MS;
  resize();

  return {
    setMotion(enabled) {
      if (motion === enabled) return;
      motion = enabled;
      toggleClass(root, "nye-still", !enabled);
      cancelAnimationFrame(frameId);
      rockets = [];
      sparks = [];
      flashes = [];
      lastFrame = 0;
      if (enabled) frameId = requestAnimationFrame(tick);
      else drawStill();
    },
    destroy() {
      motion = false;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      stopMidnight();
      stopClicks();
      root.remove();
    },
  };
}
