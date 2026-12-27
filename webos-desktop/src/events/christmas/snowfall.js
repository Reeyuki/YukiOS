import { getParticleEffect } from "../../desktopEffects/particleEffects.js";
import { createElement, toggleClass } from "../../shared/domUtils.js";
import "./snowfall.css";

let cachedLowPowerSnow =
  Number(navigator.hardwareConcurrency || 8) <= 4 ||
  document.documentElement.getAttribute("data-performance") === "potato";
const refreshLowPowerSnow = () => {
  cachedLowPowerSnow =
    Number(navigator.hardwareConcurrency || 8) <= 4 ||
    document.documentElement.getAttribute("data-performance") === "potato";
  return cachedLowPowerSnow;
};

export function mountSnowfall(layer) {
  if (getParticleEffect() === "snow") return { setMotion() {}, destroy() {} };
  const root = createElement("div", { className: "xmas-snowfall xmas-still" });
  const canvas = createElement("canvas", {
    className: "xmas-snowfall-canvas",
    attributes: { "aria-hidden": "true" },
  });
  const context = canvas.getContext("2d", { alpha: true });
  root.append(canvas);
  layer.append(root);
  const softSprites = [0.45, 0.7, 1].map(createSoftSprite);
  const crystalSprites = [0, 1, 2].map(createCrystal);
  const random = makeRandom(48271);
  const area = { width: 1, height: 1, ratio: 1, left: 0, top: 0 };
  const pointer = { x: -10000, y: -10000 };
  let flakes = [];
  let observer;
  let frameId = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let nextGust = 14000 + random() * 12000;
  let motion = false;
  let destroyed = false;
  const resize = () => {
    const bounds = layer.getBoundingClientRect();
    const previousWidth = area.width;
    const previousHeight = area.height;
    area.width = Math.max(1, bounds.width);
    area.height = Math.max(1, bounds.height);
    area.left = bounds.left;
    area.top = bounds.top;
    const lowPower = refreshLowPowerSnow();
    area.ratio = lowPower ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(area.width * area.ratio);
    canvas.height = Math.round(area.height * area.ratio);
    context.setTransform(area.ratio, 0, 0, area.ratio, 0, 0);
    const amount = Math.max(
      24,
      Math.round(
        Math.min(220, (area.width * area.height) / 12500) *
          (lowPower ? 0.5 : 1),
      ),
    );
    for (const flake of flakes) {
      flake.x *= area.width / previousWidth;
      flake.y *= area.height / previousHeight;
    }
    while (flakes.length < amount)
      flakes.push(makeFlake(flakes.length, amount));
    if (flakes.length > amount) flakes.length = amount;
    drawFrame(0);
  };
  function makeFlake(index, amount) {
    const crystal = index >= amount - 8;
    const band = crystal ? 2 : index < amount * 0.55 ? 0 : 1;
    return {
      x: random() * area.width,
      y: random() * area.height,
      band,
      phase: random() * 6.28,
      speed:
        band === 0
          ? 12 + random() * 13
          : band === 1
            ? 24 + random() * 20
            : 40 + random() * 30,
      sway: 5 + random() * 15,
      size: 0.7 + random() * 0.7,
      angle: random() * 6.28,
      turn: (random() - 0.5) * 0.18,
      crystal: Math.floor(random() * 3),
      force: 0,
    };
  }
  function drawFrame(delta) {
    context.clearRect(0, 0, area.width, area.height);
    elapsed += delta;
    let gust = 0;
    if (elapsed >= nextGust) {
      const phase = (elapsed - nextGust) / 4000;
      if (phase <= 1) gust = Math.sin(Math.PI * phase) * 16;
      else nextGust += 4000 + 14000 + random() * 12000;
    }
    const wind =
      Math.sin(elapsed * 0.00029) * 8 +
      Math.sin(elapsed * 0.00011 + 1.7) * 5 +
      gust;
    for (const flake of flakes) {
      const depth = flake.band === 0 ? 0.38 : flake.band === 1 ? 0.72 : 1;
      const dx = pointer.x - flake.x;
      const dy = pointer.y - flake.y;
      const distance = Math.hypot(dx, dy);
      const targetForce = distance < 110 ? (1 - distance / 110) * 18 : 0;
      flake.force += (targetForce - flake.force) * Math.min(1, delta * 0.004);
      const repel =
        distance > 0 && distance < 110 ? (-dx / distance) * flake.force : 0;
      flake.x +=
        ((Math.sin(elapsed * 0.0008 + flake.phase) * flake.sway +
          wind * depth +
          repel) *
          delta) /
        1000;
      flake.y += (flake.speed * depth * delta) / 1000;
      flake.angle += (flake.turn * delta) / 1000;
      if (flake.y > area.height + 24) {
        flake.y = -12;
        flake.x = random() * area.width;
      }
      if (flake.x < -16) flake.x = area.width + 12;
      if (flake.x > area.width + 16) flake.x = -12;
      if (flake.band === 2) drawCrystal(flake);
      else drawSoft(flake);
    }
  }
  function drawSoft(flake) {
    const size = (flake.band === 0 ? 8 : 13) * flake.size;
    context.globalAlpha = flake.band === 0 ? 0.55 : 0.78;
    context.drawImage(
      softSprites[flake.band],
      flake.x - size / 2,
      flake.y - size / 2,
      size,
      size,
    );
    context.globalAlpha = 1;
  }
  function drawCrystal(flake) {
    context.save();
    context.translate(flake.x, flake.y);
    context.rotate(flake.angle);
    context.globalAlpha = 0.88;
    context.drawImage(
      crystalSprites[flake.crystal],
      -flake.size * 13,
      -flake.size * 13,
      flake.size * 26,
      flake.size * 26,
    );
    context.restore();
  }
  function tick(time) {
    if (!motion || destroyed) return;
    frameId = requestAnimationFrame(tick);
    if (document.hidden) return;
    const interval = cachedLowPowerSnow ? 1000 / 20 : 1000 / 30;
    if (time - lastFrame < interval) return;
    const delta = Math.min(60, lastFrame ? time - lastFrame : interval);
    lastFrame = time;
    drawFrame(delta);
  }
  function setMotion(enabled) {
    if (destroyed || motion === enabled) return;
    motion = enabled;
    refreshLowPowerSnow();
    toggleClass(root, "xmas-still", !enabled);
    if (enabled) {
      lastFrame = 0;
      frameId = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frameId);
      frameId = 0;
      drawFrame(0);
    }
  }
  function onPointerMove(event) {
    pointer.x = event.clientX - area.left;
    pointer.y = event.clientY - area.top;
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(frameId);
    observer.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    root.remove();
  }
  observer = new ResizeObserver(resize);
  observer.observe(layer);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  resize();
  return { setMotion, destroy };
}

function createSoftSprite(scale) {
  const sprite = createElement("canvas");
  sprite.width = 48;
  sprite.height = 48;
  const context = sprite.getContext("2d");
  const colors = getComputedStyle(document.documentElement);
  const snow = resolveColor(colors.getPropertyValue("--xmas-snow").trim());
  const ice = resolveColor(colors.getPropertyValue("--xmas-ice").trim());
  const gradient = context.createRadialGradient(24, 24, 1, 24, 24, 21 * scale);
  gradient.addColorStop(0, rgba(snow, 0.9));
  gradient.addColorStop(0.42, rgba(ice, 0.48));
  gradient.addColorStop(1, rgba(ice, 0));
  context.fillStyle = gradient;
  context.fillRect(0, 0, 48, 48);
  return sprite;
}

function createCrystal(variant) {
  const sprite = createElement("canvas");
  sprite.width = 96;
  sprite.height = 96;
  const context = sprite.getContext("2d");
  const colors = getComputedStyle(document.documentElement);
  const ice = resolveColor(colors.getPropertyValue("--xmas-ice").trim());
  const snow = resolveColor(colors.getPropertyValue("--xmas-snow").trim());
  const halo = context.createRadialGradient(48, 48, 5, 48, 48, 45);
  context.globalAlpha = 0.24;
  halo.addColorStop(0, rgba(ice, 1));
  halo.addColorStop(1, rgba(ice, 0));
  context.fillStyle = halo;
  context.fillRect(0, 0, 96, 96);
  context.globalAlpha = 1;
  context.strokeStyle = variant === 1 ? snow : ice;
  context.lineWidth = variant === 2 ? 2.3 : 1.7;
  context.lineCap = "round";
  for (let arm = 0; arm < 6; arm += 1) {
    context.save();
    context.translate(48, 48);
    context.rotate((arm * Math.PI) / 3);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -39);
    context.stroke();
    const branch = variant === 0 ? 18 : variant === 1 ? 21 : 16;
    for (let step = 0; step < 2; step += 1) {
      const y = -branch - step * 11;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(-7, y - 8);
      context.moveTo(0, y);
      context.lineTo(7, y - 8);
      context.stroke();
    }
    context.restore();
  }
  return sprite;
}

function resolveColor(value) {
  if (value.startsWith("#")) return value;
  const probe = createElement("canvas").getContext("2d");
  probe.fillStyle = value;
  return probe.fillStyle;
}

function rgba(color, alpha) {
  const value = color.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red},${green},${blue},${alpha})`;
}

function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
