import { createElement } from "../../shared/domUtils.js";
import "./pumpkinLights.css";

const LANTERN_CAP =
  '<path class="hween-lantern-detail" d="M14 0 H18 V7 H14Z"/>';
const LANTERN_ART = [
  `${LANTERN_CAP}<path class="hween-lantern-body" d="M16 8 Q22 4 27 9 Q33 17 28 27 Q23 34 16 32 Q9 34 4 27 Q-1 17 5 9 Q10 4 16 8Z"/><path class="hween-lantern-face" d="M7 18 L11 12 L14 18Z M18 18 L21 12 L25 18Z M6 21 L10 24 L13 22 L16 25 L19 22 L22 24 L26 21 Q23 30 16 30 Q9 30 6 21Z"/>`,
  `${LANTERN_CAP}<path class="hween-lantern-body" d="M16 5 Q27 5 27 18 V35 L23 31 L19 36 L16 32 L13 36 L9 31 L5 35 V18 Q5 5 16 5Z"/><path class="hween-lantern-face" d="M10 17 a2.4 3.4 0 1 0 4.8 0 a2.4 3.4 0 1 0 -4.8 0Z M17.2 17 a2.4 3.4 0 1 0 4.8 0 a2.4 3.4 0 1 0 -4.8 0Z M13.5 25 a2.5 3 0 1 0 5 0 a2.5 3 0 1 0 -5 0Z"/>`,
  `${LANTERN_CAP}<path class="hween-lantern-body" d="M11 6 L14 11 H18 L21 6 L22 14 Q27 11 32 13 Q28 18 29 25 Q24 22 21 26 Q19 32 16 34 Q13 32 11 26 Q8 22 3 25 Q4 18 0 13 Q5 11 10 14Z"/><path class="hween-lantern-face" d="M12 16 L15 18 L12 19Z M20 16 L17 18 L20 19Z M14 22 H18 L17 25 L16 22 L15 25Z"/>`,
  `${LANTERN_CAP}<path class="hween-lantern-body" d="M16 5 Q29 5 29 18 Q29 24 24 27 V34 H8 V27 Q3 24 3 18 Q3 5 16 5Z"/><path class="hween-lantern-face" d="M7 17 a3.8 4 0 1 0 7.6 0 a3.8 4 0 1 0 -7.6 0Z M17.4 17 a3.8 4 0 1 0 7.6 0 a3.8 4 0 1 0 -7.6 0Z M16 21 L18 25 H14Z M12 28 H13.4 V34 H12Z M15.3 28 H16.7 V34 H15.3Z M18.6 28 H20 V34 H18.6Z"/>`,
];

export function mountPumpkinLights(layer) {
  const root = createElement("div", { className: "hween-lights-root" });
  layer.append(root);
  let resizeTimer;
  let width = 0;
  let destroyed = false;
  const rebuild = () => {
    const nextWidth = layer.clientWidth;
    if (Math.abs(nextWidth - width) <= 8 || nextWidth <= 0) return;
    width = nextWidth;
    root.replaceChildren();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "hween-lights-wire-svg");
    svg.setAttribute("viewBox", `0 0 ${width} 84`);
    svg.setAttribute("preserveAspectRatio", "none");
    const path = document.createElementNS(svg.namespaceURI, "path");
    const segments = [];
    for (let x = 0; x < width; x += 240)
      segments.push(`M ${x} 2 Q ${x + 120} 30 ${Math.min(width, x + 240)} 2`);
    path.setAttribute("d", segments.join(" "));
    path.setAttribute("class", "hween-lights-wire");
    svg.append(path);
    root.append(svg);
    for (let x = 0, index = 0; x <= width; x += 58, index += 1) {
      const section = Math.min(Math.floor(x / 240), Math.ceil(width / 240) - 1);
      const start = section * 240;
      const span = Math.min(240, width - start) || 240;
      const t = Math.max(0, Math.min(1, (x - start) / span));
      const y = 2 + 112 * t * (1 - t);
      const angle = (Math.atan((112 * (1 - 2 * t)) / span) * 180) / Math.PI;
      const types = ["pumpkin", "ghost", "bat", "skull"];
      const bulb = createElement("span", {
        className: `hween-lantern hween-lantern-${types[index % types.length]} hween-lantern-group-${index % 5}`,
      });
      bulb.style.setProperty("--hween-lantern-x", `${x}px`);
      bulb.style.setProperty("--hween-lantern-y", `${y}px`);
      bulb.style.setProperty("--hween-lantern-angle", `${angle}deg`);
      bulb.innerHTML = `<span class="hween-bulb-glow"></span><svg viewBox="0 0 32 38" aria-hidden="true">${LANTERN_ART[index % types.length]}</svg>`;
      root.append(bulb);
    }
    for (const side of ["left", "right"]) {
      const web = createElement("div", {
        className: `hween-cobweb hween-cobweb-${side}`,
      });
      web.innerHTML =
        '<svg viewBox="0 0 150 150" aria-hidden="true"><path d="M0 0 Q40 20 150 0 M0 0 Q20 42 0 150 M0 0 L150 150 M0 40 L40 0 M0 80 L80 0 M0 120 L120 0 M40 0 Q34 25 0 40 M80 0 Q65 38 0 80 M120 0 Q95 58 0 120 M150 0 Q114 72 0 150 M0 40 Q68 54 150 0 M0 80 Q82 79 150 0 M0 120 Q105 92 150 0"/><circle cx="42" cy="17" r="1.4"/><circle cx="18" cy="69" r="1.2"/><circle cx="89" cy="36" r="1.2"/></svg>';
      root.append(web);
    }
    const spider = createElement("div", { className: "hween-spider" });
    spider.innerHTML =
      '<span class="hween-spider-thread"></span><svg viewBox="0 0 40 36" aria-hidden="true"><path d="M17 17 Q8 10 3 5 M15 20 Q7 18 2 16 M15 23 Q8 28 3 33 M19 25 Q14 31 11 35 M23 17 Q31 10 37 5 M25 20 Q33 18 38 16 M25 23 Q32 28 37 33 M21 25 Q26 31 29 35"/><circle cx="20" cy="15" r="7"/><circle cx="20" cy="26" r="5"/><circle cx="18" cy="14" r="1"/><circle cx="22" cy="14" r="1"/></svg>';
    root.append(spider);
  };
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 150);
  });
  observer.observe(layer);
  rebuild();
  return {
    setMotion(enabled) {
      root.classList.toggle("hween-still", !enabled);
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
