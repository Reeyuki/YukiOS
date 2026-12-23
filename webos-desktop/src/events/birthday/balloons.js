import "./balloons.css";
import { createElement, toggleClass } from "../../shared/domUtils.js";
import { watchWallpaperClicks } from "../wallpaperPointer.js";

const palettes = ["pink", "mint", "sky-blue", "lemon", "lilac"];
const shapes = ["round", "heart", "star", "cat"];

export function mountBalloons(layer) {
  const root = createElement("div", {
    className: "bday-balloon-root bday-still",
  });
  layer.append(root);
  const balloons = [];
  const effects = new Set();
  let width = 0;
  let height = 0;
  let enabled = false;
  let frame = 0;
  let last = 0;
  let accumulator = 0;
  let bundleTimer = 0;
  let bundle = null;
  let destroyed = false;
  const random = (min, max) => min + Math.random() * (max - min);
  const makeBalloon = (index, count, y) => {
    const nearness = Math.random();
    const item = {
      x: random(0, Math.max(1, width)),
      y,
      size: 38 + nearness * 40,
      speed: 14 + nearness * 20,
      phase: random(0, 6.28),
      sway: random(12, 38),
      visible: true,
      popped: false,
      shift: 0,
    };
    item.element = createElement("div", { className: "bday-balloon-item" });
    item.svg = balloonSvg(index);
    item.element.innerHTML = item.svg;
    item.element.style.setProperty(
      "--bday-balloon-opacity",
      (0.6 + nearness * 0.38).toFixed(2),
    );
    item.element.style.width = `${item.size}px`;
    item.element.style.height = `${item.size * 1.5}px`;
    placeStill(item);
    root.append(item.element);
    balloons.push(item);
    return item;
  };
  const count = () => (width < 520 ? 8 : 14);
  const placeStill = (item) => {
    const sway = Math.sin(item.phase) * item.sway;
    item.shift = sway;
    item.element.style.transform = `translate3d(${item.x + sway}px,${item.y}px,0)`;
  };
  const resizeObserver = new ResizeObserver((entries) => {
    const rect = entries[0].contentRect;
    width = rect.width;
    height = rect.height;
    const wanted = count();
    while (balloons.length < wanted)
      makeBalloon(balloons.length, wanted, random(0, height));
    while (balloons.length > wanted) balloons.pop().element.remove();
  });
  resizeObserver.observe(layer);
  function balloonSvg(index) {
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    const id = `bday-balloon-${index}-${Math.floor(Math.random() * 1000000)}`;
    const body =
      shape === "heart"
        ? '<path d="M50 78C42 70 12 50 12 30C12 8 39 5 50 24C61 5 88 8 88 30C88 50 58 70 50 78Z"/>'
        : shape === "star"
          ? '<path d="M50 4L61 35L94 36L68 56L77 88L50 69L23 88L32 56L6 36L39 35Z"/>'
          : '<path d="M50 8C74 8 89 27 88 49C87 70 72 83 50 84C28 83 13 70 12 49C11 27 26 8 50 8Z"/>';
    const cat =
      shape === "cat"
        ? '<path d="M20 27L24 1L44 12zM56 12L76 1L80 27z" fill="var(--bday-${palette})" stroke="var(--bday-${palette}-dark)" stroke-width="2"/><circle cx="39" cy="47" r="2"/><circle cx="61" cy="47" r="2"/><path d="M47 55Q50 59 53 55M50 58V63M50 63L44 66M50 63L56 66" fill="none" stroke="var(--bday-white)" stroke-width="2"/>'
        : "";
    return `<svg viewBox="0 0 100 150" aria-hidden="true"><defs><radialGradient id="${id}" cx="32%" cy="24%"><stop stop-color="var(--bday-white)"/><stop offset=".25" stop-color="var(--bday-${palette})"/><stop offset="1" stop-color="var(--bday-${palette}-dark)"/></radialGradient></defs><g fill="url(#${id})" stroke="var(--bday-${palette}-dark)" stroke-width="2">${body}<path class="bday-balloon-string" d="M50 84C44 101 57 111 50 124C44 135 54 141 50 149" fill="none" stroke="var(--bday-cream)" stroke-width="1.5"/></g><path d="M27 31Q31 18 43 18Q34 26 32 42" fill="var(--bday-white)" opacity=".55"/><path d="M18 48Q20 24 39 15" fill="none" stroke="var(--bday-white)" stroke-width="2" opacity=".6"/>${cat}</svg>`;
  }
  function pop(item) {
    if (item.popped) return;
    item.popped = true;
    item.visible = false;
    item.element.style.opacity = "0";
    const centerX = item.x + item.shift + item.size / 2;
    const centerY = item.y + item.size * 0.45;
    const ring = createElement("div", { className: "bday-balloon-ring" });
    root.append(ring);
    ring.style.left = `${centerX}px`;
    ring.style.top = `${centerY}px`;
    effects.add(ring);
    ring.animate(
      [
        { transform: "translate(-50%,-50%) scale(.2)", opacity: 1 },
        { transform: "translate(-50%,-50%) scale(2.8)", opacity: 0 },
      ],
      { duration: 360 },
    ).onfinish = () => {
      ring.remove();
      effects.delete(ring);
    };
    for (let pieceIndex = 0; pieceIndex < 14; pieceIndex += 1) {
      const piece = createElement("i", {
        className: `bday-balloon-piece bday-balloon-piece-${pieceIndex % 3}`,
      });
      root.append(piece);
      piece.style.left = `${centerX}px`;
      piece.style.top = `${centerY}px`;
      effects.add(piece);
      const angle = (Math.PI * 2 * pieceIndex) / 14;
      piece.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * random(24, 70)}px,${Math.sin(angle) * random(24, 70)}px) rotate(${random(90, 360)}deg) scale(.2)`,
            opacity: 0,
          },
        ],
        { duration: 480 },
      ).onfinish = () => {
        piece.remove();
        effects.delete(piece);
      };
    }
    setTimeout(() => {
      if (destroyed) return;
      item.y = height + random(20, 180);
      item.x = random(0, width);
      item.element.innerHTML = balloonSvg(balloons.indexOf(item));
      item.popped = false;
      item.visible = true;
      item.element.style.opacity = "";
    }, 2000);
  }
  function updateBundle(delta) {
    bundleTimer += delta;
    if (bundleTimer >= 40000 && !bundle) {
      bundleTimer = 0;
      bundle = createElement("div", { className: "bday-balloon-bundle" });
      for (let index = 0; index < 6; index += 1) {
        const balloon = createElement("span", {
          className: "bday-balloon-bundle-item",
        });
        balloon.innerHTML = balloonSvg(index + 40);
        bundle.append(balloon);
      }
      const present = createElement("span", {
        className: "bday-balloon-present",
      });
      bundle.append(present);
      root.append(bundle);
      bundle.style.top = `${random(20, 35)}%`;
      bundle.animate(
        [
          { transform: `translateX(-240px)` },
          { transform: `translateX(${width + 240}px)` },
        ],
        { duration: 24000 },
      ).onfinish = () => {
        bundle?.remove();
        bundle = null;
      };
    }
  }
  function tick(time) {
    if (!enabled || destroyed) return;
    frame = requestAnimationFrame(tick);
    if (!last) last = time;
    accumulator += Math.min(50, time - last);
    last = time;
    if (accumulator < 25) return;
    const delta = accumulator / 1000;
    accumulator = 0;
    balloons.forEach((item) => {
      if (!item.visible) return;
      item.y -= item.speed * delta;
      if (item.y < -item.size - 60) {
        item.y = height + random(20, 180);
        item.x = random(0, width);
        item.element.innerHTML = balloonSvg(balloons.indexOf(item));
      }
      const sway =
        Math.sin(time / 1300 + item.phase) * item.sway +
        Math.sin(time / 2700 + item.phase) * item.sway * 0.35;
      item.shift = sway;
      const tilt = Math.sin(time / 1300 + item.phase) * 7;
      item.element.style.transform = `translate3d(${item.x + sway}px,${item.y}px,0) rotate(${tilt}deg)`;
    });
    updateBundle(delta * 1000);
  }
  function popAt(pointerX, pointerY) {
    if (!enabled) return;
    balloons.forEach((item) => {
      if (!item.visible) return;
      const centerX = item.x + item.shift + item.size / 2;
      const centerY = item.y + item.size * 0.45;
      if (
        Math.hypot(pointerX - centerX, pointerY - centerY) <=
        item.size / 2 + 6
      )
        pop(item);
    });
  }
  const stopClicks = watchWallpaperClicks(layer, popAt);
  function setMotion(motionEnabled) {
    if (enabled === motionEnabled) return;
    enabled = motionEnabled;
    toggleClass(root, "bday-still", !motionEnabled);
    if (motionEnabled) {
      last = 0;
      frame = requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    balloons.forEach(placeStill);
    effects.forEach((effect) => {
      effect.getAnimations().forEach((animation) => animation.cancel());
      effect.remove();
    });
    effects.clear();
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    enabled = false;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    stopClicks();
    effects.forEach((effect) => effect.remove());
    effects.clear();
    root.remove();
  }
  return { setMotion, destroy };
}
