import { createElement, toggleClass } from "../../shared/domUtils.js";
import "./skyline.css";

const VIEW_WIDTH = 1600;
const GROUND = 300;
const TOWER_GAP = { from: 1060, to: 1280, top: 216 };
const ROOFS = ["parapet", "stepped", "spire", "dome", "slant"];
const LAYERS = {
  far: { count: 38, width: [26, 30], top: [90, 90] },
  mid: { count: 27, width: [44, 34], top: [110, 105] },
  near: { count: 15, width: [92, 44], top: [204, 44] },
};

const createRandom = (start) => {
  let seed = start;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};

const range = (count, build) =>
  Array.from({ length: count }, (entry, index) => build(index)).join("");

const beaconArt = (x, y) =>
  `<circle class="nye-city-beacon" cx="${x}" cy="${y}" r="2.4"/>`;

function roofArt(kind, x, top, width) {
  const middle = x + width / 2;
  const right = x + width;
  if (kind === "stepped")
    return `<path class="nye-city-body" d="M${x + width * 0.16} ${top}v-9h${width * 0.14}v-9h${width * 0.4}v9h${width * 0.14}v9z"/><path class="nye-city-rim" d="M${x + width * 0.3} ${top - 18}h${width * 0.4}"/>`;
  if (kind === "spire")
    return `<path class="nye-city-body" d="M${x + 5} ${top}L${middle - 2} ${top - 24}V${top - 46}h4V${top - 24}L${right - 5} ${top}z"/><path class="nye-city-rim" d="M${x + 5} ${top}L${middle - 2} ${top - 24}V${top - 46}"/>${beaconArt(middle, top - 48)}`;
  if (kind === "dome")
    return `<path class="nye-city-body" d="M${x + 4} ${top}Q${x + 5} ${top - 24} ${middle} ${top - 26}Q${right - 5} ${top - 24} ${right - 4} ${top}z"/><path class="nye-city-rim" d="M${x + 4} ${top}Q${x + 5} ${top - 24} ${middle} ${top - 26}v-10"/>`;
  if (kind === "slant")
    return `<path class="nye-city-body" d="M${x} ${top}V${top - 22}L${right} ${top}z"/><path class="nye-city-rim" d="M${x} ${top - 22}L${right} ${top}"/>`;
  return `<path class="nye-city-body" d="M${x} ${top}v-5h5v3h${width - 10}v-3h5v5z"/><path class="nye-city-rim" d="M${x} ${top - 5}h5v3h${width - 10}v-3h5"/>`;
}

function rooftopArt(x, top, width) {
  const tank = x + width * 0.3;
  const mast = x + width * 0.78;
  const posts = range(
    8,
    (index) => `M${x + 4 + (index * (width - 8)) / 7} ${top}v-7`,
  );
  return `<path class="nye-city-rail" d="M${x + 4} ${top - 7}h${width - 8}${posts}"/><path class="nye-city-body" d="M${tank - 9} ${top}v-10h2v10zM${tank + 7} ${top}v-10h2v10zM${tank - 11} ${top - 10}v-14l11-7 11 7v14z"/><path class="nye-city-rim" d="M${tank - 11} ${top - 10}v-14l11-7 11 7"/><path class="nye-city-rail" d="M${mast} ${top}v-26m-6 6h12m-9 6h6"/>${beaconArt(mast, top - 28)}`;
}

function windowArt(random, x, top, width) {
  const columns = Math.floor((width - 12) / 9);
  const rows = Math.floor((GROUND - top - 14) / 12);
  const inset = (width - columns * 9 + 4) / 2;
  let markup = "";
  for (let cell = 0; cell < columns * rows; cell += 1) {
    if (random() > 0.45) continue;
    const isCool = random() < 0.3;
    const isBlinking = random() < 0.05;
    const style = isBlinking
      ? ` style="animation-delay:${(-random() * 9).toFixed(1)}s"`
      : "";
    markup += `<rect class="nye-city-window${isCool ? " nye-city-cool" : ""}${isBlinking ? " nye-city-blink" : ""}"${style} x="${Math.round(x + inset + (cell % columns) * 9)}" y="${Math.round(top + 10 + Math.floor(cell / columns) * 12)}" width="5" height="6"/>`;
  }
  return markup;
}

function layerArt(name, random) {
  const { count, width: widths, top: tops } = LAYERS[name];
  const step = VIEW_WIDTH / count;
  const buildings = range(count, (index) => {
    const width = Math.round(widths[0] + random() * widths[1]);
    const x = Math.round(index * step + (random() - 0.5) * 14);
    let top = Math.round(tops[0] + random() * tops[1]);
    const isInGap = x + width > TOWER_GAP.from && x < TOWER_GAP.to;
    if (name === "mid" && isInGap) top = Math.max(top, TOWER_GAP.top + 24);
    const body = `<path class="nye-city-body" d="M${x} ${GROUND}V${top}h${width}V${GROUND}z"/>`;
    if (name === "far")
      return `${body}${index % 4 === 0 ? `<path class="nye-city-body" d="M${x + width / 2 - 1} ${top}v-22h2v22z"/>` : ""}`;
    const roof =
      name === "mid"
        ? roofArt(ROOFS[Math.floor(random() * ROOFS.length)], x, top, width)
        : rooftopArt(x, top, width);
    return `${roof}${body}<path class="nye-city-edge" d="M${x + 0.5} ${GROUND}V${top}"/>${windowArt(random, x, top, width)}`;
  });
  return `<svg class="nye-city-svg nye-city-${name}" viewBox="0 0 ${VIEW_WIDTH} ${GROUND}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${buildings}</svg>`;
}

const reflectionArt = (random) =>
  range(
    56,
    () =>
      `<i class="nye-city-reflection" style="left:${(random() * 98).toFixed(1)}%;top:${Math.round(3 + random() * 20)}px;width:${Math.round(10 + random() * 46)}px;animation-delay:${(-random() * 8).toFixed(1)}s"></i>`,
  );

export function mountSkyline(layer) {
  const random = createRandom(2027);
  const root = createElement("div", {
    className: "nye-city-root nye-still",
    html: `<div class="nye-city-glow"></div>${layerArt("far", random)}${layerArt("mid", random)}${layerArt("near", random)}<div class="nye-city-water">${reflectionArt(random)}</div>`,
  });
  layer.append(root);
  return {
    setMotion(enabled) {
      toggleClass(root, "nye-still", !enabled);
    },
    destroy() {
      root.remove();
    },
  };
}
