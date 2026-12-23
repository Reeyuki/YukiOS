import { createElement } from "../../shared/domUtils.js";
import "./stringLights.css";

const bulbColors = [
  "xmas-red",
  "xmas-gold",
  "xmas-green",
  "xmas-blue",
  "xmas-violet",
];

export function mountStringLights(layer) {
  const root = createElement("div", { className: "xmas-lights-root" });
  layer.append(root);
  let observer;
  let resizeTimer;
  let width = 0;
  let destroyed = false;
  const rebuild = () => {
    const nextWidth = layer.clientWidth;
    if (Math.abs(nextWidth - width) <= 8 || nextWidth <= 0) return;
    width = nextWidth;
    root.replaceChildren();
    const count = Math.max(1, Math.ceil(width / 230));
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "xmas-lights-svg");
    svg.setAttribute("viewBox", `0 0 ${width} 76`);
    svg.setAttribute("preserveAspectRatio", "none");
    const pathParts = [];
    for (let index = 0; index < count; index += 1) {
      const start = (index * width) / count;
      const end = ((index + 1) * width) / count;
      const span = end - start;
      const depth = 16 + (index % 6) * 2;
      pathParts.push(
        `M ${start} 1 Q ${start + span / 2} ${depth * 2} ${end} 1`,
      );
      if (index > 0) {
        const sprig = createElement("div", {
          className: "xmas-lights-sprig",
          html: '<svg viewBox="0 0 46 30" aria-hidden="true"><path d="M23 28 Q22 16 8 7 M23 27 Q26 15 39 6 M22 25 Q13 20 4 18 M24 23 Q34 20 43 15 M20 22 Q17 12 18 3 M26 20 Q29 11 28 3 M14 18 Q10 13 8 11 M32 17 Q37 12 38 9 M18 16 Q14 9 13 6 M28 15 Q32 8 34 5 M17 23 Q9 22 6 22 M29 22 Q37 22 40 20"/><circle cx="17" cy="23" r="3"/><circle cx="29" cy="22" r="3"/><circle cx="16" cy="22" r=".8"/><circle cx="28" cy="21" r=".8"/><path d="M8 9 Q14 5 19 10 Q17 15 11 15Z"/></svg>',
        });
        sprig.style.setProperty("--xmas-sprig-x", `${start}px`);
        root.append(sprig);
      }
    }
    const wire = document.createElementNS(svg.namespaceURI, "path");
    wire.setAttribute("d", pathParts.join(" "));
    wire.setAttribute("class", "xmas-lights-wire");
    svg.append(wire);
    const twist = wire.cloneNode();
    twist.setAttribute("class", "xmas-lights-wire xmas-lights-wire-twist");
    svg.append(twist);
    root.append(svg);
    const bulbCount = Math.ceil(width / 34);
    for (let index = 0; index <= bulbCount; index += 1) {
      const x = Math.min(width, index * 34);
      const swagIndex = Math.min(count - 1, Math.floor(x / (width / count)));
      const start = (swagIndex * width) / count;
      const span = width / count;
      const depth = 16 + (swagIndex % 6) * 2;
      const t = (x - start) / span;
      const y = 1 + 4 * depth * t * (1 - t);
      const angle =
        (Math.atan((4 * depth * (1 - 2 * t)) / span) * 180) / Math.PI;
      const group = index % 5;
      const bulb = createElement("span", {
        className: `xmas-bulb xmas-bulb-group-${group} xmas-bulb-color-${bulbColors[index % bulbColors.length]}`,
      });
      const glow = createElement("span", { className: "xmas-bulb-glow" });
      bulb.style.setProperty("--xmas-bulb-x", `${x}px`);
      bulb.style.setProperty("--xmas-bulb-y", `${y}px`);
      bulb.style.setProperty("--xmas-bulb-angle", `${angle}deg`);
      bulb.append(glow);
      root.append(bulb);
    }
  };
  const schedule = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 150);
  };
  observer = new ResizeObserver(schedule);
  observer.observe(layer);
  rebuild();
  return {
    setMotion(enabled) {
      root.classList.toggle("xmas-still", !enabled);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(resizeTimer);
      observer.disconnect();
      root.remove();
    },
  };
}
