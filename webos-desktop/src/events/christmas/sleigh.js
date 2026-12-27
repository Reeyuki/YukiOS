import { createElement } from "../../shared/domUtils.js";
import { sleighArt } from "./sleighArt.js";
import "./sleigh.css";

export function mountSleigh(layer) {
  const root = createElement("div", {
    className: "xmas-sleigh-root xmas-still",
  });
  const mover = createElement("div", { className: "xmas-sleigh-mover" });
  const inner = createElement("div", { className: "xmas-sleigh-inner" });
  const facing = createElement("div", { className: "xmas-sleigh-facing" });
  inner.innerHTML = sleighArt();
  facing.append(inner);
  mover.append(facing);
  root.append(mover);
  const sparks = Array.from({ length: 28 }, () =>
    createElement("i", { className: "xmas-sleigh-sparkle" }),
  );
  sparks.forEach((spark) => root.append(spark));
  layer.append(root);
  let timer = 0;
  let flightTimer = 0;
  let enabled = false;
  let active = false;
  let direction = 1;
  let sparkIndex = 0;
  let animation;
  let layerOffset = { left: 0, top: 0 };
  let lowPowerMode =
    Number(navigator.hardwareConcurrency || 8) <= 4 ||
    ["potato", "performance"].includes(
      document.documentElement.getAttribute("data-performance"),
    );
  const burst = () => {
    if (!active || !enabled || lowPowerMode) return;
    if (document.hidden) {
      flightTimer = setTimeout(burst, 250);
      return;
    }
    const box = inner.getBoundingClientRect();
    const spark = sparks[sparkIndex++ % sparks.length];
    spark.style.left = `${box.left - layerOffset.left + box.width * (direction > 0 ? 0.09 : 0.91)}px`;
    spark.style.top = `${box.top - layerOffset.top + box.height * 0.72}px`;
    spark.animate(
      [
        { opacity: 0.95, transform: "translate(0,0) scale(1)" },
        { opacity: 0, transform: "translate(0,30px) scale(.2)" },
      ],
      { duration: 1600, easing: "ease-out" },
    );
    flightTimer = setTimeout(burst, 120);
  };
  const schedule = (delay) => {
    timer = setTimeout(fly, delay);
  };
  const fly = () => {
    if (!enabled) return;
    active = true;
    const areaRect = layer.getBoundingClientRect();
    layerOffset = { left: areaRect.left, top: areaRect.top };
    root.classList.add("xmas-sleigh-flying");
    facing.classList.toggle("xmas-sleigh-reversed", direction < 0);
    const width = layer.clientWidth;
    const artWidth = Math.min(340, Math.max(200, width * 0.2));
    root.style.setProperty("--xmas-art-width", `${artWidth}px`);
    animation = mover.animate(
      direction > 0
        ? [
            { transform: `translate3d(${-artWidth}px, 8vh, 0) rotate(-4deg)` },
            {
              transform: `translate3d(${width * 0.3}px, 3vh, 0) rotate(-1deg)`,
            },
            {
              transform: `translate3d(${width * 0.68}px, 5vh, 0) rotate(2deg)`,
            },
            { transform: `translate3d(${width + 20}px, 8vh, 0) rotate(4deg)` },
          ]
        : [
            { transform: `translate3d(${width}px, 8vh, 0) rotate(4deg)` },
            {
              transform: `translate3d(${width * 0.68}px, 5vh, 0) rotate(2deg)`,
            },
            {
              transform: `translate3d(${width * 0.3}px, 3vh, 0) rotate(-1deg)`,
            },
            { transform: `translate3d(${-artWidth}px, 8vh, 0) rotate(-4deg)` },
          ],
      { duration: 16000, easing: "ease-in-out", fill: "forwards" },
    );
    burst();
    flightTimer = setTimeout(finish, 16000);
  };
  const finish = () => {
    active = false;
    root.classList.remove("xmas-sleigh-flying");
    direction *= -1;
    schedule(70000 + Math.random() * 60000);
  };
  return {
    setMotion(value) {
      enabled = Boolean(value);
      root.classList.toggle("xmas-still", !enabled);
      if (!enabled) {
        clearTimeout(timer);
        clearTimeout(flightTimer);
        active = false;
        if (animation) animation.cancel();
        root.classList.remove("xmas-sleigh-flying");
        sparks.forEach((spark) => {
          spark.getAnimations().forEach((item) => item.cancel());
        });
      } else if (!active) schedule(6000);
    },
    destroy() {
      enabled = false;
      active = false;
      clearTimeout(timer);
      clearTimeout(flightTimer);
      if (animation) animation.cancel();
      sparks.forEach((spark) =>
        spark.getAnimations().forEach((item) => item.cancel()),
      );
      root.remove();
    },
  };
}
