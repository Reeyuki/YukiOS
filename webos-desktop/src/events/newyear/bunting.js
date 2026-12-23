import "./bunting.css";
import { createElement, toggleClass } from "../../shared/domUtils.js";

const colors = ["gold", "rose", "violet", "cyan", "silver"];
const PENNANT_SPACING = 46;
const svgNs = "http://www.w3.org/2000/svg";

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(svgNs, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

function addGradients(root) {
  const svg = svgElement("svg", {
    class: "nye-bunting-defs",
    "aria-hidden": "true",
  });
  const defs = svgElement("defs");
  const stops = {
    gold: ["--nye-gold-light", "--nye-gold", "--nye-gold-dark"],
    rose: ["--nye-white", "--nye-rose", "--nye-gold-dark"],
    violet: ["--nye-white", "--nye-violet", "--nye-ink"],
    cyan: ["--nye-white", "--nye-cyan", "--nye-ink"],
    silver: ["--nye-white", "--nye-silver", "--nye-silver-dark"],
  };
  for (const color of colors) {
    const gradient = svgElement("linearGradient", {
      id: `nye-bunting-${color}`,
      x1: "0",
      y1: "0",
      x2: "1",
      y2: "1",
    });
    stops[color].forEach((tone, index) => {
      gradient.append(
        svgElement("stop", {
          offset: `${index * 50}%`,
          "stop-color": `var(${tone})`,
        }),
      );
    });
    defs.append(gradient);
  }
  svg.append(defs);
  root.append(svg);
}

function swagY(x, width) {
  const phase = (x % 300) / 300;
  return 7 + (34 * (1 - Math.cos(phase * Math.PI * 2))) / 2;
}

function makePennant(character, index, x, y, width) {
  const color = colors[index % colors.length];
  const angle = (Math.atan2(swagY(x + 5, width) - y, 5) * 180) / Math.PI;
  const item = createElement("div", {
    className: `nye-bunting-pennant${character === " " ? " nye-bunting-star" : ""}`,
  });
  item.style.left = `${x}px`;
  item.style.top = `${y}px`;
  item.style.setProperty("--nye-bunting-angle", `${angle}deg`);
  item.style.setProperty("--nye-bunting-delay", `${(index % 7) * -0.7}s`);
  item.style.setProperty("--nye-bunting-duration", `${4 + (index % 3)}s`);
  const svg = svgElement("svg", {
    viewBox: "0 0 34 48",
    "aria-hidden": "true",
  });
  svg.append(
    svgElement("path", {
      d: "M2 3 Q17 0 32 3 L32 34 L17 45 L2 34 Z",
      fill: `url(#nye-bunting-${color})`,
      stroke: "var(--nye-gold-light)",
      "stroke-width": "1.2",
    }),
  );
  svg.append(
    svgElement("path", {
      d: "M27 5 L27 32 L17 41",
      fill: "none",
      stroke: "var(--nye-gold-dark)",
      "stroke-width": "2",
      opacity: ".55",
    }),
  );
  svg.append(
    svgElement("path", {
      d: "M4 5 Q17 2 30 5",
      fill: "none",
      stroke: "var(--nye-white)",
      opacity: ".8",
    }),
  );
  svg.append(
    svgElement("circle", {
      cx: "17",
      cy: "5",
      r: "2",
      fill: "var(--nye-gold-light)",
    }),
  );
  if (character === " ") {
    svg.append(
      svgElement("path", {
        d: "M17 13 L19 19 L25 19 L20 23 L22 29 L17 25 L12 29 L14 23 L9 19 L15 19 Z",
        fill: "var(--nye-white)",
      }),
    );
  } else {
    const text = svgElement("text", {
      x: "17",
      y: "29",
      "text-anchor": "middle",
    });
    text.textContent = character;
    svg.append(text);
  }
  item.append(svg);
  return item;
}

function makeRope(width) {
  const rope = svgElement("svg", {
    class: "nye-bunting-rope",
    viewBox: `0 0 ${width} 60`,
    preserveAspectRatio: "none",
  });
  let path = "";
  for (let x = 0; x <= width; x += 10) {
    const y = swagY(x, width);
    path += `${x === 0 ? "M" : "L"}${x} ${y} `;
  }
  rope.append(
    svgElement("path", { d: path, class: "nye-bunting-rope-shadow" }),
  );
  rope.append(svgElement("path", { d: path, class: "nye-bunting-rope-light" }));
  return rope;
}

function makeDisco(index, x, y) {
  const ball = createElement("div", { className: "nye-bunting-disco" });
  ball.style.left = `${x}px`;
  ball.style.top = `${y}px`;
  ball.style.setProperty("--nye-bunting-delay", `${index * -0.6}s`);
  const facets = Array.from({ length: 12 }, () =>
    createElement("i", { className: "nye-bunting-facet" }),
  );
  facets.forEach((facet) => ball.append(facet));
  return ball;
}

function makeStreamers(corner) {
  const group = createElement("div", {
    className: `nye-bunting-streamers nye-bunting-streamers-${corner}`,
  });
  for (let index = 0; index < 3; index += 1) {
    const ribbon = createElement("i", { className: "nye-bunting-streamer" });
    ribbon.style.setProperty("--nye-bunting-index", index);
    group.append(ribbon);
  }
  return group;
}

function choosePhrase(phrases, slots) {
  return phrases.find((phrase) => phrase.length <= slots) || "";
}

function fillRoot(root, width, phrases) {
  root.replaceChildren();
  addGradients(root);
  root.append(makeRope(width));
  const slots = Math.floor((width - 34) / PENNANT_SPACING) + 1;
  const phrase = choosePhrase(phrases, slots);
  const firstLetter = Math.floor((slots - phrase.length) / 2);
  const margin = (width - (slots - 1) * PENNANT_SPACING) / 2;
  for (let index = 0; index < slots; index += 1) {
    const x = margin + index * PENNANT_SPACING;
    root.append(
      makePennant(
        phrase[index - firstLetter] || " ",
        index,
        x,
        swagY(x, width) + 3,
        width,
      ),
    );
  }
  for (let x = 145, index = 0; x < width; x += 300, index += 1) {
    root.append(makeDisco(index, x, swagY(x, width) + 20));
  }
  root.append(makeStreamers("left"), makeStreamers("right"));
}

export function mountBunting(layer, phrases) {
  const root = createElement("div", { className: "nye-bunting-root" });
  layer.append(root);
  let rebuildTimer = 0;
  let previousWidth = 0;
  let destroyed = false;
  let observer;
  const resize = (entries) => {
    if (destroyed) return;
    const width = Math.round(entries[0].contentRect.width);
    if (Math.abs(width - previousWidth) <= 8) return;
    previousWidth = width;
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(
      () => fillRoot(root, previousWidth, phrases),
      150,
    );
  };
  observer = new ResizeObserver(resize);
  observer.observe(layer);
  fillRoot(root, Math.max(320, layer.clientWidth), phrases);
  function setMotion(enabled) {
    toggleClass(root, "nye-still", !enabled);
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearTimeout(rebuildTimer);
    observer.disconnect();
    root.remove();
  }
  setMotion(false);
  return { setMotion, destroy };
}
