import { $, createElement } from "../../shared/domUtils.js";
import "./taskbarSlime.css";

export function mountTaskbarSlime(layer) {
  const root = createElement("div", { className: "hween-taskbar-slime" });
  layer.append(root);
  const taskbar = $("#taskbar");
  let resizeTimer;
  let destroyed = false;
  const rebuild = () => {
    const width = layer.clientWidth;
    if (width <= 0) return;
    const points = [];
    let seed = 7319;
    for (let x = 0; x < width; x += 1) {
      seed = (seed * 16807) % 2147483647;
      const step = 22 + (seed % 34);
      points.push([x, 5 + (seed % 10)]);
      x += step - 1;
    }
    points.push([width, points[points.length - 1]?.[1] ?? 9]);
    const path = points
      .map((point, index) =>
        index === 0
          ? `M ${point[0]} ${point[1]}`
          : `Q ${points[index - 1][0]} ${points[index - 1][1]} ${(points[index - 1][0] + point[0]) / 2} ${(points[index - 1][1] + point[1]) / 2}`,
      )
      .join(" ");
    root.innerHTML = `<svg class="hween-slime-svg" viewBox="0 0 ${width} 18" preserveAspectRatio="none"><path class="hween-slime-body" d="${path} L ${width} ${points[points.length - 1][1]} L ${width} 18 L 0 18 Z"/><path class="hween-slime-highlight" d="${path}"/><g class="hween-slime-bubbles">${Array.from({ length: 7 }, (_, index) => `<circle class="hween-slime-bubble hween-slime-bubble-${index}" cx="${(index * 173 + 61) % width}" cy="${7 + (index % 5)}" r="2"/>`).join("")}</g></svg>`;
  };
  const updatePosition = () =>
    root.classList.toggle(
      "hween-slime-hidden",
      taskbar?.classList.contains("position-top") ||
        taskbar?.classList.contains("position-left") ||
        taskbar?.classList.contains("position-right"),
    );
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 150);
  });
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
      root.classList.toggle("hween-still", !enabled);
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
