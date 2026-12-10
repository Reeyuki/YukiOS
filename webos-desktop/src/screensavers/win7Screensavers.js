import { os, StorageKeys } from "../framework.js";
import { createElement } from "../shared/domUtils.js";
import "./win7Screensavers.css";

export const CLASSIC_LOCK_ID = "classic";
export const DEFAULT_SCREENSAVER_ID = "bubbles";

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

const bubblesSaver = {
  id: "bubbles",
  label: "Bubbles",
  description: "Glass soap bubbles drift and bounce",
  desk: true,
  init(view) {
    const bubbles = [];
    const count = Math.round(
      Math.max(8, Math.min(20, (view.W * view.H) / 45000)),
    );
    let attempts = 0;
    while (bubbles.length < count && attempts++ < 600) {
      const radius = Math.min(view.W, view.H) * randomBetween(0.065, 0.1);
      const angle = randomBetween(0, 6.28);
      const speed = randomBetween(0.3, 0.6);
      const bubble = {
        x: randomBetween(radius, Math.max(radius + 1, view.W - radius)),
        y: randomBetween(radius, Math.max(radius + 1, view.H - radius)),
        r: radius,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        s: speed,
        rot: randomBetween(0, 6.28),
        hue: [330, 52, 105, 200, 275, 20, 170][Math.floor(randomBetween(0, 7))],
      };
      if (
        bubbles.every(
          (other) =>
            Math.hypot(other.x - bubble.x, other.y - bubble.y) >
            other.r + bubble.r + 4,
        )
      ) {
        bubbles.push(bubble);
      }
    }
    view.state.b = bubbles;
  },
  draw(view) {
    const ctx = view.ctx;
    const bubbles = view.state.b || [];
    ctx.clearRect(0, 0, view.W, view.H);
    for (const bubble of bubbles) {
      const speedNow = Math.hypot(bubble.vx, bubble.vy) || 1;
      const drift = 1 + (bubble.s / speedNow - 1) * 0.02;
      bubble.vx *= drift;
      bubble.vy *= drift;
      bubble.x += bubble.vx;
      bubble.y += bubble.vy;
      bubble.rot += 0.006;
      if (bubble.x < bubble.r) {
        bubble.x = bubble.r;
        bubble.vx = Math.abs(bubble.vx);
      }
      if (bubble.x > view.W - bubble.r) {
        bubble.x = view.W - bubble.r;
        bubble.vx = -Math.abs(bubble.vx);
      }
      if (bubble.y < bubble.r) {
        bubble.y = bubble.r;
        bubble.vy = Math.abs(bubble.vy);
      }
      if (bubble.y > view.H - bubble.r) {
        bubble.y = view.H - bubble.r;
        bubble.vy = -Math.abs(bubble.vy);
      }
    }
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const first = bubbles[i];
        const second = bubbles[j];
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const dist = Math.hypot(dx, dy);
        const minDist = first.r + second.r;
        if (dist < minDist && dist > 0) {
          const nx = dx / dist;
          const ny = dy / dist;
          const push = (minDist - dist) * 0.2;
          first.x -= nx * push;
          first.y -= ny * push;
          second.x += nx * push;
          second.y += ny * push;
          const approach =
            (first.vx - second.vx) * nx + (first.vy - second.vy) * ny;
          if (approach > 0) {
            const impulse = approach * 0.9;
            first.vx -= impulse * nx;
            first.vy -= impulse * ny;
            second.vx += impulse * nx;
            second.vy += impulse * ny;
          }
        }
      }
    }
    for (const bubble of bubbles) {
      const r = bubble.r;
      const x = bubble.x;
      const y = bubble.y;
      const hue = bubble.hue;
      let gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, "rgba(255,255,255,.03)");
      gradient.addColorStop(0.7, `hsla(${hue},90%,72%,.05)`);
      gradient.addColorStop(0.9, `hsla(${hue},95%,66%,.3)`);
      gradient.addColorStop(1, `hsla(${hue},100%,82%,.7)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.283);
      ctx.fill();
      gradient = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      gradient.addColorStop(0, `hsla(${hue},100%,75%,0)`);
      gradient.addColorStop(1, `hsla(${hue + 45},100%,72%,.35)`);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = r * 0.07;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.965, 0, 6.283);
      ctx.stroke();
      ctx.strokeStyle = `hsla(${hue},100%,88%,.8)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, r - 0.7), 0, 6.283);
      ctx.stroke();
      ctx.save();
      ctx.translate(x - r * 0.56, y - r * 0.56);
      ctx.rotate(-0.78);
      ctx.scale(1, 0.38);
      gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.17);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.55, "rgba(255,255,255,.8)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.17, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
  },
};

function spawnRibbon(view) {
  const angle = randomBetween(0, 6.28);
  view.state.r.push({
    x: randomBetween(view.W * 0.2, view.W * 0.8),
    y: randomBetween(view.H * 0.2, view.H * 0.8),
    a: angle,
    turn: randomBetween(-0.03, 0.03),
    hue: randomBetween(0, 360),
    w: (randomBetween(14, 30) * Math.min(view.W, view.H)) / 700,
    pts: [],
    life: randomBetween(220, 420),
    age: 0,
  });
}

const ribbonsSaver = {
  id: "ribbons",
  label: "Ribbons",
  description: "Colorful ribbons weave across the screen",
  desk: false,
  init(view) {
    view.state.r = [];
    view.ctx.fillStyle = "#000";
    view.ctx.fillRect(0, 0, view.W, view.H);
  },
  draw(view) {
    const ctx = view.ctx;
    ctx.fillStyle = "rgba(0,0,0,.08)";
    ctx.fillRect(0, 0, view.W, view.H);
    if (view.state.r.length < 5 && Math.random() < 0.03) spawnRibbon(view);
    ctx.globalCompositeOperation = "lighter";
    view.state.r = view.state.r.filter((ribbon) => {
      ribbon.age++;
      if (ribbon.age < ribbon.life) {
        ribbon.turn += randomBetween(-0.004, 0.004);
        ribbon.turn = Math.max(-0.045, Math.min(0.045, ribbon.turn));
        ribbon.a += ribbon.turn;
        const speed = Math.min(view.W, view.H) / 180;
        ribbon.x += Math.cos(ribbon.a) * speed;
        ribbon.y += Math.sin(ribbon.a) * speed;
        if (
          ribbon.x < 0 ||
          ribbon.x > view.W ||
          ribbon.y < 0 ||
          ribbon.y > view.H
        ) {
          ribbon.a += 0.08;
        }
        const twist = Math.cos(ribbon.age * 0.05) * ribbon.w;
        const nx = -Math.sin(ribbon.a) * twist;
        const ny = Math.cos(ribbon.a) * twist;
        ribbon.pts.push([
          ribbon.x + nx,
          ribbon.y + ny,
          ribbon.x - nx,
          ribbon.y - ny,
        ]);
        const pts = ribbon.pts;
        const count = pts.length;
        if (count > 1) {
          const prev = pts[count - 2];
          const last = pts[count - 1];
          const fade = Math.min(1, (ribbon.life - ribbon.age) / 60);
          const gradient = ctx.createLinearGradient(
            last[0],
            last[1],
            last[2],
            last[3],
          );
          gradient.addColorStop(
            0,
            `hsla(${ribbon.hue + ribbon.age * 0.4},100%,60%,${0.55 * fade})`,
          );
          gradient.addColorStop(
            0.5,
            `hsla(${ribbon.hue + 40 + ribbon.age * 0.4},100%,75%,${0.8 * fade})`,
          );
          gradient.addColorStop(
            1,
            `hsla(${ribbon.hue + 80 + ribbon.age * 0.4},100%,55%,${0.45 * fade})`,
          );
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.moveTo(prev[0], prev[1]);
          ctx.lineTo(last[0], last[1]);
          ctx.lineTo(last[2], last[3]);
          ctx.lineTo(prev[2], prev[3]);
          ctx.fill();
        }
      }
      return ribbon.age < ribbon.life + 80;
    });
    ctx.globalCompositeOperation = "source-over";
  },
};

const mystifySaver = {
  id: "mystify",
  label: "Mystify",
  description: "Trails draw shifting geometric shapes",
  desk: false,
  init(view) {
    view.state.m = [0, 1].map((index) => ({
      hue: index * 180,
      pts: Array.from({ length: 4 }, () => ({
        x: randomBetween(0, view.W),
        y: randomBetween(0, view.H),
        vx: randomBetween(-3, 3) || 1,
        vy: randomBetween(-3, 3) || 1,
      })),
      trail: [],
    }));
    view.ctx.fillStyle = "#000";
    view.ctx.fillRect(0, 0, view.W, view.H);
  },
  draw(view) {
    const ctx = view.ctx;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, view.W, view.H);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "round";
    for (const shape of view.state.m || []) {
      shape.hue = (shape.hue + 0.5) % 360;
      for (const point of shape.pts) {
        point.x += point.vx;
        point.y += point.vy;
        if (point.x < 0 || point.x > view.W) point.vx *= -1;
        if (point.y < 0 || point.y > view.H) point.vy *= -1;
      }
      if (view.t % 4 === 0) {
        shape.trail.unshift(shape.pts.map((point) => [point.x, point.y]));
        if (shape.trail.length > 7) shape.trail.pop();
      }
      shape.trail.forEach((points, trailIndex) => {
        const alpha = 1 - trailIndex / 7;
        for (const [lineWidth, lineAlpha] of [
          [7, 0.15],
          [2, 1],
        ]) {
          ctx.lineWidth = lineWidth;
          ctx.strokeStyle = `hsla(${shape.hue + trailIndex * 6},100%,60%,${alpha * lineAlpha})`;
          ctx.beginPath();
          points.forEach((point, pointIndex) =>
            pointIndex
              ? ctx.lineTo(point[0], point[1])
              : ctx.moveTo(point[0], point[1]),
          );
          ctx.closePath();
          ctx.stroke();
        }
      });
    }
    ctx.globalCompositeOperation = "source-over";
  },
};

const text3dSaver = {
  id: "text3d",
  label: "3D Text",
  description: "The current time bounces in 3D letters",
  desk: false,
  init(view) {
    view.state.p = { x: view.W / 2, y: view.H / 2, vx: 1.1, vy: 0.8 };
  },
  draw(view) {
    const ctx = view.ctx;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, view.W, view.H);
    const pos = view.state.p;
    if (!pos) return;
    const timeText = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
    const fontSize = Math.min(view.W, view.H) * 0.16;
    ctx.font = `bold ${fontSize}px "Segoe UI",Tahoma,Arial,sans-serif`;
    const textWidth = ctx.measureText(timeText).width;
    pos.x += pos.vx;
    pos.y += pos.vy;
    if (pos.x < textWidth * 0.45 || pos.x > view.W - textWidth * 0.45) {
      pos.vx *= -1;
    }
    if (pos.y < fontSize * 0.7 || pos.y > view.H - fontSize * 0.7) {
      pos.vy *= -1;
    }
    pos.x = Math.max(
      Math.min(pos.x, view.W - textWidth * 0.45),
      textWidth * 0.45,
    );
    pos.y = Math.max(Math.min(pos.y, view.H - fontSize * 0.7), fontSize * 0.7);
    const angle = Math.sin(view.t * 0.012) * 0.9;
    const squeeze = Math.cos(angle);
    const tilt = Math.sin(view.t * 0.009) * 0.25;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.transform(squeeze, tilt * 0.3, 0, 1, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const depth = Math.round(fontSize * 0.14);
    const depthX = Math.sin(angle) * 1.1;
    for (let i = depth; i > 0; i--) {
      const lightness = 18 + (i / depth) * 14;
      ctx.fillStyle = `hsl(215,70%,${lightness}%)`;
      ctx.fillText(timeText, -depthX * i, i * 0.5);
    }
    const gradient = ctx.createLinearGradient(
      0,
      -fontSize * 0.5,
      0,
      fontSize * 0.5,
    );
    gradient.addColorStop(0, "#e8f6ff");
    gradient.addColorStop(0.45, "#6fc3ff");
    gradient.addColorStop(0.55, "#1f7fd6");
    gradient.addColorStop(1, "#9fe0ff");
    ctx.fillStyle = gradient;
    ctx.fillText(timeText, 0, 0);
    ctx.restore();
  },
};

const blankSaver = {
  id: "blank",
  label: "Blank",
  description: "A plain black screen",
  desk: false,
  init(view) {
    view.ctx.fillStyle = "#000";
    view.ctx.fillRect(0, 0, view.W, view.H);
  },
  draw(view) {
    view.ctx.fillStyle = "#000";
    view.ctx.fillRect(0, 0, view.W, view.H);
  },
};

export const WIN7_SCREENSAVERS = [
  bubblesSaver,
  ribbonsSaver,
  mystifySaver,
  text3dSaver,
  blankSaver,
];

export function findWin7Screensaver(id) {
  return WIN7_SCREENSAVERS.find((saver) => saver.id === id) || null;
}

export function getScreensaverId() {
  let saved = null;
  try {
    saved = os.storage.get(StorageKeys.win7Screensaver);
  } catch {}
  if (saved === CLASSIC_LOCK_ID) return saved;
  return findWin7Screensaver(saved) ? saved : DEFAULT_SCREENSAVER_ID;
}

export function setScreensaverId(id) {
  if (id !== CLASSIC_LOCK_ID && !findWin7Screensaver(id)) return false;
  try {
    os.storage.set(StorageKeys.win7Screensaver, id);
  } catch {
    return false;
  }
  return true;
}

export const SCREENSAVER_WAIT_OPTIONS = [
  { value: "1", label: "1 minute" },
  { value: "5", label: "5 minutes" },
  { value: "10", label: "10 minutes" },
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "0", label: "Never" },
];

export function getScreensaverWaitMinutes() {
  let raw = null;
  try {
    raw = os.storage.get(StorageKeys.screensaverWaitMinutes);
  } catch {}
  const parsed = Number.parseInt(raw, 10);
  return SCREENSAVER_WAIT_OPTIONS.some(
    (option) => Number(option.value) === parsed,
  )
    ? parsed
    : 15;
}

export function getScreensaverWaitMs() {
  const minutes = getScreensaverWaitMinutes();
  return minutes > 0 ? minutes * 60 * 1000 : 0;
}

export function mountScreensaver(canvas, saverId, options = {}) {
  const ctx = canvas.getContext("2d");
  const maxDpr = options.maxDpr || 2;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  let saver = findWin7Screensaver(saverId) || bubblesSaver;
  const view = { ctx, W: 0, H: 0, t: 0, state: {} };
  let rafId = null;
  let destroyed = false;
  let intersecting = true;
  let stillFrameDrawn = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.W = width;
    view.H = height;
    saver.init(view);
    stillFrameDrawn = false;
  }

  function frame() {
    if (destroyed) return;
    if (!canvas.isConnected) {
      destroy();
      return;
    }
    if (intersecting && !document.hidden) {
      if (reducedMotion) {
        if (!stillFrameDrawn) {
          saver.draw(view);
          stillFrameDrawn = true;
        }
      } else {
        saver.draw(view);
        view.t++;
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(canvas);
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      intersecting = entries[0] ? entries[0].isIntersecting : true;
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(canvas);

  resize();
  rafId = requestAnimationFrame(frame);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
  }

  return {
    setScreensaver(nextId) {
      if (destroyed) return;
      saver = findWin7Screensaver(nextId) || bubblesSaver;
      view.state = {};
      view.t = 0;
      ctx.clearRect(0, 0, view.W, view.H);
      saver.init(view);
      stillFrameDrawn = false;
    },
    destroy,
  };
}

function createScreensaverStage(overlayClassName, hintText) {
  const wrap = createElement("div", { className: overlayClassName });
  const canvas = createElement("canvas", { className: "win7-saver-canvas" });
  canvas.setAttribute("aria-hidden", "true");
  const hint = createElement("div", {
    className: "win7-saver-hint",
    text: hintText,
  });
  wrap.appendChild(canvas);
  wrap.appendChild(hint);
  document.body.appendChild(wrap);
  return { wrap, canvas, hint };
}

let desktopPreview = null;

export function getDesktopPreviewSaverId() {
  return desktopPreview ? desktopPreview.saver.id : null;
}

export function startDesktopScreensaverPreview(saverId, onStop) {
  const saver = findWin7Screensaver(saverId);
  if (!saver) return null;
  if (desktopPreview) {
    desktopPreview.saver = saver;
    desktopPreview.onStop = onStop || null;
    desktopPreview.wrap.classList.toggle("win7-saver-desk", !!saver.desk);
    desktopPreview.mount.setScreensaver(saver.id);
    return saver.id;
  }
  const wrap = createElement("div", { className: "win7-saver-desktop" });
  const canvas = createElement("canvas", { className: "win7-saver-canvas" });
  canvas.setAttribute("aria-hidden", "true");
  const stopChip = createElement("button", {
    className: "win7-saver-stop-chip",
    attributes: { type: "button" },
  });
  const stopIcon = createElement("i", { className: "fas fa-times" });
  stopIcon.setAttribute("aria-hidden", "true");
  stopChip.appendChild(stopIcon);
  stopChip.appendChild(document.createTextNode("Stop preview"));
  wrap.appendChild(canvas);
  wrap.appendChild(stopChip);
  document.body.appendChild(wrap);
  wrap.classList.toggle("win7-saver-desk", !!saver.desk);
  const mount = mountScreensaver(canvas, saver.id);

  function onKeydown(event) {
    if (event.key === "Escape") stopDesktopScreensaverPreview();
  }

  function onChipClick() {
    stopDesktopScreensaverPreview();
  }

  desktopPreview = {
    saver,
    onStop: onStop || null,
    wrap,
    mount,
    onKeydown,
    onChipClick,
  };
  stopChip.addEventListener("click", onChipClick);
  document.addEventListener("keydown", onKeydown, true);
  return saver.id;
}

export function stopDesktopScreensaverPreview() {
  if (!desktopPreview) return;
  const preview = desktopPreview;
  desktopPreview = null;
  document.removeEventListener("keydown", preview.onKeydown, true);
  preview.mount.destroy();
  preview.wrap.remove();
  if (preview.onStop) preview.onStop();
}

export function toggleDesktopScreensaverPreview(saverId, onStop) {
  if (desktopPreview && desktopPreview.saver.id === saverId) {
    stopDesktopScreensaverPreview();
    return null;
  }
  return startDesktopScreensaverPreview(saverId, onStop);
}

export function showLockScreensaver(saverId, onWake) {
  const saver = findWin7Screensaver(saverId) || bubblesSaver;
  const stage = createScreensaverStage(
    "win7-saver-overlay win7-saver-lock",
    "Click or press any key to unlock",
  );
  const wrap = stage.wrap;
  const canvas = stage.canvas;
  wrap.classList.toggle("win7-saver-desk", !!saver.desk);
  const mount = mountScreensaver(canvas, saver.id);
  const startedAt = Date.now();
  let anchorX = null;
  let anchorY = null;
  let destroyed = false;
  let idleTimer = null;

  function pokeIdle() {
    wrap.classList.remove("idle");
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => wrap.classList.add("idle"), 2500);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (idleTimer) clearTimeout(idleTimer);
    wrap.removeEventListener("pointermove", onPointerMove);
    wrap.removeEventListener("pointerdown", onPointerWake);
    document.removeEventListener("keydown", onKeydown, true);
    mount.destroy();
    wrap.remove();
  }

  function wake() {
    if (Date.now() - startedAt < 500) return false;
    destroy();
    if (onWake) onWake();
    return true;
  }

  function onPointerMove(event) {
    pokeIdle();
    if (Date.now() - startedAt < 500) return;
    if (anchorX === null) {
      anchorX = event.clientX;
      anchorY = event.clientY;
      return;
    }
    if (Math.hypot(event.clientX - anchorX, event.clientY - anchorY) > 8) {
      wake();
    }
  }

  function onPointerWake() {
    wake();
  }

  function onKeydown(event) {
    if (Date.now() - startedAt < 500) return;
    event.preventDefault();
    event.stopPropagation();
    wake();
  }

  wrap.addEventListener("pointermove", onPointerMove);
  wrap.addEventListener("pointerdown", onPointerWake);
  document.addEventListener("keydown", onKeydown, true);
  pokeIdle();

  return { destroy };
}
