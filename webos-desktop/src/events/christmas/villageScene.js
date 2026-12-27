import { createElement } from "../../shared/domUtils.js";
import { cabinLargeArt, cabinSmallArt } from "./villageCabins.js";
import { treeArt, snowmanArt, lampArt } from "./villageTree.js";
import {
  hillFarArt,
  hillMidArt,
  hillNearArt,
  pineArt,
} from "./villageLandscape.js";
import "./villageScene.css";

export function mountVillage(layer) {
  const root = createElement("div", { className: "xmas-village" });
  const far = createElement("div", {
    className: "xmas-village-depth xmas-village-far",
    html: hillFarArt(),
  });
  const mid = createElement("div", {
    className: "xmas-village-depth xmas-village-mid",
    html: hillMidArt(),
  });
  const near = createElement("div", {
    className: "xmas-village-depth xmas-village-near",
    html: hillNearArt(),
  });
  for (let index = 0; index < 9; index++)
    far.append(
      createElement("div", {
        className: `xmas-village-pine xmas-village-far-pine`,
        html: pineArt(index % 3),
      }),
    );
  for (let index = 0; index < 8; index++)
    mid.append(
      createElement("div", {
        className: "xmas-village-pine xmas-village-mid-pine",
        html: pineArt((index + 1) % 3),
      }),
    );
  const small = createElement("div", {
    className: "xmas-village-object xmas-village-small-cabin",
    html: cabinSmallArt(),
  });
  const large = createElement("div", {
    className: "xmas-village-object xmas-village-large-cabin",
    html: cabinLargeArt(),
  });
  const tree = createElement("div", {
    className: "xmas-village-object xmas-village-tree",
    html: treeArt(),
  });
  const lamp = createElement("div", {
    className: "xmas-village-object xmas-village-lamp",
    html: lampArt(),
  });
  const snowman = createElement("div", {
    className: "xmas-village-object xmas-village-snowman",
    html: snowmanArt(),
  });
  const drift = createElement("div", { className: "xmas-village-drift" });
  near.append(small, large, tree, lamp, snowman, drift);
  for (let index = 0; index < 10; index += 1) {
    const glint = createElement("i", { className: "xmas-village-glint" });
    glint.style.setProperty("--xmas-glint", String(index));
    glint.style.setProperty("--xmas-glint-rise", String((index * 7) % 13));
    near.append(glint);
  }
  root.append(far, mid, near);
  layer.append(root);
  let frameId = 0,
    motionEnabled = true,
    targetX = 0,
    targetY = 0,
    currentX = 0,
    currentY = 0;
  const animate = () => {
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;
    far.style.transform = `translate3d(${(currentX * 0.2).toFixed(2)}px, ${(currentY * 0.2).toFixed(2)}px, 0)`;
    mid.style.transform = `translate3d(${(currentX * 0.45).toFixed(2)}px, ${(currentY * 0.45).toFixed(2)}px, 0)`;
    near.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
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
      root.classList.toggle("xmas-still", !motionEnabled);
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
