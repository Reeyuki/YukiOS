import { $, createElement } from "../../shared/domUtils.js";
import "./taskbarSnow.css";

export function mountTaskbarSnow(layer) {
  const root = createElement("div", { className: "xmas-taskbar-snow" });
  layer.append(root);
  const taskbar = $("#taskbar");
  let resizeTimer;
  let width = 0;
  let destroyed = false;
  const rebuild = () => {
    const nextWidth = layer.clientWidth;
    if (Math.abs(nextWidth - width) <= 8 || nextWidth <= 0) return;
    width = nextWidth;
    const points = [];
    let seed = 4271;
    for (let x = 0; x < width; x += 1) {
      seed = (seed * 16807) % 2147483647;
      const step = 26 + (seed % 35);
      const height = 7 + (seed % 10);
      points.push([x, height]);
      x += step - 1;
    }
    points.push([width, points[points.length - 1]?.[1] ?? 10]);
    const topPath = points
      .map((point, index) =>
        index === 0
          ? `M ${point[0]} ${point[1]}`
          : `Q ${points[index - 1][0]} ${points[index - 1][1]} ${(points[index - 1][0] + point[0]) / 2} ${(points[index - 1][1] + point[1]) / 2}`,
      )
      .join(" ");
    const crestPath = points
      .map((point, index) =>
        index === 0
          ? `M ${point[0]} ${Math.max(2, point[1] - 2)}`
          : `Q ${points[index - 1][0]} ${Math.max(2, points[index - 1][1] - 2)} ${(points[index - 1][0] + point[0]) / 2} ${Math.max(2, (points[index - 1][1] + point[1]) / 2 - 2)}`,
      )
      .join(" ");
    let sparkles = "";
    for (let index = 0; index < 30; index += 1) {
      seed = (seed * 16807) % 2147483647;
      const x = seed % Math.max(1, width);
      seed = (seed * 16807) % 2147483647;
      sparkles += `<circle cx="${x}" cy="${2 + (seed % 14)}" r=".7"/>`;
    }
    root.innerHTML = `<svg class="xmas-snow-svg" viewBox="0 0 ${width} 18" preserveAspectRatio="none"><defs><linearGradient id="xmas-snow-gradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--xmas-snow)"/><stop offset=".58" stop-color="var(--xmas-snow-shade)"/><stop offset="1" stop-color="var(--xmas-ice)"/></linearGradient></defs><path class="xmas-snow-drift" d="${topPath} L ${width} ${points[points.length - 1][1]} L ${width} 18 L 0 18 Z"/><path class="xmas-snow-crest" d="${crestPath}"/><g class="xmas-snow-sparkles">${sparkles}</g></svg>`;
  };
  const schedule = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 150);
  };
  const updatePosition = () =>
    root.classList.toggle(
      "xmas-snow-hidden",
      taskbar?.classList.contains("position-top") ||
        taskbar?.classList.contains("position-left") ||
        taskbar?.classList.contains("position-right"),
    );
  const observer = new ResizeObserver(schedule);
  const mutationObserver = new MutationObserver(updatePosition);
  observer.observe(layer);
  if (taskbar)
    mutationObserver.observe(taskbar, {
      attributes: true,
      attributeFilter: ["class"],
    });
  rebuild();
  updatePosition();
  return {
    setMotion(enabled) {
      root.classList.toggle("xmas-still", !enabled);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(resizeTimer);
      observer.disconnect();
      mutationObserver.disconnect();
      root.remove();
    },
  };
}
