import { createElement } from "../../shared/domUtils.js";
import { mansionArt, moonArt } from "./hauntedHouse.js";
import {
  deadTreeArt,
  tombstoneArt,
  pumpkinArt,
  fenceArt,
  scarecrowArt,
} from "./graveyardArt.js";
import "./hauntedScene.css";

const hillArt = (path, fill) =>
  `<svg class="hween-hill" viewBox="0 0 1600 200" preserveAspectRatio="none" aria-hidden="true"><path d="${path} V200 H0Z" fill="${fill}"/><path d="${path}" fill="none" stroke="var(--hween-moon)" stroke-opacity=".38" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
const FAR_HILL =
  "M0 90 Q140 30 300 74 T640 60 Q900 4 1120 22 T1420 70 T1600 48";
const MID_HILL = "M0 40 Q180 84 380 48 T780 62 T1180 34 T1600 66";
const NEAR_HILL = "M0 62 Q220 14 460 52 T900 40 T1300 60 T1600 30";

export function mountHaunted(layer) {
  const root = createElement("div", { className: "hween-scene hween-still" });
  const far = createElement("div", {
    className: "hween-depth hween-far",
    html: hillArt(FAR_HILL, "var(--hween-hill-far)"),
  });
  const mid = createElement("div", {
    className: "hween-depth hween-mid",
    html: hillArt(MID_HILL, "var(--hween-hill-mid)"),
  });
  const near = createElement("div", {
    className: "hween-depth hween-near",
    html: hillArt(NEAR_HILL, "var(--hween-hill-near)"),
  });
  const moon = createElement("div", {
    className: "hween-object hween-moon",
    html: moonArt(),
  });
  const mansion = createElement("div", {
    className: "hween-object hween-mansion",
    html: mansionArt(),
  });
  far.append(
    moon,
    mansion,
    createElement("div", {
      className: "hween-object hween-tree hween-tree-one",
      html: deadTreeArt(0),
    }),
    createElement("div", {
      className: "hween-object hween-tree hween-tree-two",
      html: deadTreeArt(1),
    }),
  );
  mid.append(
    createElement("div", {
      className: "hween-object hween-fence",
      html: fenceArt(),
    }),
  );
  const placements = [14, 20, 27, 37, 44, 50];
  placements.forEach((position, index) => {
    const stone = createElement("div", {
      className: `hween-object hween-tomb hween-tomb-${index % 3}`,
      html: tombstoneArt(index % 3),
    });
    stone.style.setProperty("--hween-left", `${position}%`);
    stone.style.setProperty("--hween-depth", index % 2 ? "17%" : "27%");
    mid.append(stone);
  });
  const scarecrow = createElement("div", {
    className: "hween-object hween-scarecrow",
    html: scarecrowArt(),
  });
  mid.append(scarecrow);
  [
    [22, 0, 26],
    [25, 1, 16],
    [44, 2, 23],
    [47, 0, 14],
    [78, 1, 18],
  ].forEach(([position, variant, size]) => {
    const pumpkin = createElement("div", {
      className: "hween-object hween-pumpkin",
      html: pumpkinArt(variant),
    });
    pumpkin.style.setProperty("--hween-left", `${position}%`);
    pumpkin.style.setProperty("--hween-size", String(size));
    near.append(pumpkin);
  });
  for (let index = 0; index < 18; index += 1) {
    const tuft = createElement("i", { className: "hween-grass" });
    tuft.style.setProperty("--hween-grass-x", `${index * 5.7}%`);
    near.append(tuft);
  }
  root.append(far, mid, near);
  layer.append(root);
  let frameId = 0,
    motionEnabled = false,
    targetX = 0,
    targetY = 0,
    currentX = 0,
    currentY = 0;
  const animate = () => {
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;
    root.style.setProperty("--hween-pointer-x", `${currentX.toFixed(2)}px`);
    root.style.setProperty("--hween-pointer-y", `${currentY.toFixed(2)}px`);
    if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) < 0.12) {
      frameId = 0;
      return;
    }
    frameId = requestAnimationFrame(animate);
  };
  const updatePointer = (event) => {
    targetX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 10;
    targetY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 6;
    if (motionEnabled && !frameId) frameId = requestAnimationFrame(animate);
  };
  window.addEventListener("pointermove", updatePointer, { passive: true });
  return {
    setMotion(enabled) {
      motionEnabled = Boolean(enabled);
      root.classList.toggle("hween-still", !motionEnabled);
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      if (motionEnabled && (targetX || targetY))
        frameId = requestAnimationFrame(animate);
    },
    destroy() {
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", updatePointer);
      root.remove();
    },
  };
}
