import { createElement } from "../../shared/domUtils.js";
import { witchArt } from "./witchArt.js";
import "./witch.css";

export function mountWitch(layer) {
  const root = createElement("div", {
    className: "hween-witch-root hween-still",
  });
  const mover = createElement("div", { className: "hween-witch-mover" });
  const facing = createElement("div", { className: "hween-witch-facing" });
  const inner = createElement("div", {
    className: "hween-witch-inner",
    html: witchArt(),
  });
  facing.append(inner);
  mover.append(facing);
  root.append(mover);
  const sparks = Array.from({ length: 28 }, (_, index) =>
    createElement("i", {
      className: `hween-witch-spark hween-witch-spark-${index % 2}`,
    }),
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
  const burst = () => {
    if (!active || !enabled) return;
    const box = inner.getBoundingClientRect();
    const area = layer.getBoundingClientRect();
    const spark = sparks[sparkIndex++ % sparks.length];
    spark.style.left = `${box.left - area.left + box.width * (direction > 0 ? 0.13 : 0.87)}px`;
    spark.style.top = `${box.top - area.top + box.height * 0.77}px`;
    spark.animate(
      [
        { opacity: 0.95, transform: "translate(0,0) scale(1)" },
        { opacity: 0, transform: "translate(0,24px) scale(.2)" },
      ],
      { duration: 1500, easing: "ease-out" },
    );
    flightTimer = setTimeout(burst, 100);
  };
  const schedule = (delay) => {
    timer = setTimeout(fly, delay);
  };
  const fly = () => {
    if (!enabled) return;
    active = true;
    root.classList.add("hween-witch-flying");
    facing.classList.toggle("hween-witch-reversed", direction < 0);
    const width = layer.clientWidth;
    const artWidth = Math.min(240, Math.max(150, width * 0.14));
    root.style.setProperty("--hween-witch-width", `${artWidth}px`);
    const frames =
      direction > 0
        ? [
            { transform: `translate3d(${-artWidth}px, 7vh, 0) rotate(-4deg)` },
            {
              transform: `translate3d(${width * 0.2}px, 10vh, 0) rotate(2deg)`,
            },
            { transform: `translate3d(${width * 0.4}px, 6vh, 0) rotate(5deg)` },
            {
              transform: `translate3d(${width * 0.55}px, 8vh, 0) rotate(-7deg) scale(.96)`,
            },
            {
              transform: `translate3d(${width * 0.78}px, 12vh, 0) rotate(1deg)`,
            },
            {
              transform: `translate3d(${width + artWidth}px, 9vh, 0) rotate(4deg)`,
            },
          ]
        : [
            { transform: `translate3d(${width}px, 9vh, 0) rotate(4deg)` },
            {
              transform: `translate3d(${width * 0.8}px, 12vh, 0) rotate(1deg)`,
            },
            {
              transform: `translate3d(${width * 0.55}px, 8vh, 0) rotate(-7deg) scale(.96)`,
            },
            { transform: `translate3d(${width * 0.4}px, 6vh, 0) rotate(5deg)` },
            {
              transform: `translate3d(${width * 0.2}px, 10vh, 0) rotate(2deg)`,
            },
            { transform: `translate3d(${-artWidth}px, 7vh, 0) rotate(-4deg)` },
          ];
    animation = mover.animate(frames, {
      duration: 14000,
      easing: "ease-in-out",
      fill: "forwards",
    });
    burst();
    flightTimer = setTimeout(finish, 14000);
  };
  const finish = () => {
    active = false;
    root.classList.remove("hween-witch-flying");
    direction *= -1;
    schedule(60000 + Math.random() * 60000);
  };
  return {
    setMotion(value) {
      enabled = Boolean(value);
      root.classList.toggle("hween-still", !enabled);
      if (!enabled) {
        clearTimeout(timer);
        clearTimeout(flightTimer);
        active = false;
        if (animation) animation.cancel();
        root.classList.remove("hween-witch-flying");
        sparks.forEach((spark) =>
          spark.getAnimations().forEach((item) => item.cancel()),
        );
      } else if (!active) schedule(7000);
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
