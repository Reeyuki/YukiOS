import "./popper.css";
import {
  createElement,
  $$,
  bindEvent,
  toggleClass,
  setText,
} from "../../shared/domUtils.js";
import { newYearGreeting } from "./schedule.js";

const resolutions = [
  "Close at least one browser tab.",
  "Name files something other than final2.",
  "Empty the trash before it unionises.",
  "Read the error message first.",
  "Back up the thing you just thought of.",
  "Stop blaming the cache.",
  "Sort the desktop, then admire it.",
  "Drink water during long builds.",
  "Give every window some personal space.",
  "Learn one new keyboard shortcut.",
  "Let the cursor rest on Sundays.",
  "Finish one side project. Any of them.",
];

export function mountPopper(layer) {
  const root = createElement("div", { className: "nye-popper-root" });
  const card = createElement("div", {
    className: "nye-popper-card",
    attributes: { role: "status" },
  });
  const greeting = createElement("strong", {
    className: "nye-popper-greeting",
    text: newYearGreeting(),
  });
  const resolution = createElement("span", {
    className: "nye-popper-resolution",
  });
  const button = createElement("button", {
    className: "nye-popper-button",
    attributes: { type: "button", "aria-label": "Pop the New Year popper" },
  });
  button.innerHTML =
    '<svg viewBox="0 0 96 96" aria-hidden="true"><path class="nye-popper-star" d="M19 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path class="nye-popper-star" d="M74 26l2 4 4 2-4 1-2 5-2-5-4-1 4-2z"/><g transform="rotate(-42 48 56)"><path class="nye-popper-cone" d="M28 34L68 34L52 88Q48 92 44 88Z"/><path class="nye-popper-stripe-gold" d="M30.5 43L65.5 43L62.8 52L33.2 52Z"/><path class="nye-popper-stripe-violet" d="M36.2 62L59.8 62L57.1 71L38.9 71Z"/><path class="nye-popper-stripe-gold" d="M41.6 80L54.4 80L52 88Q48 92 44 88Z"/><path class="nye-popper-highlight" d="M35 44L45 80"/><path class="nye-popper-shadow" d="M62 44L52 80"/><ellipse class="nye-popper-rim" cx="48" cy="34" rx="20" ry="6"/><ellipse class="nye-popper-mouth" cx="48" cy="34" rx="15" ry="3.6"/><path class="nye-popper-streamer nye-popper-streamer-a" d="M42 33C34 24 46 20 38 10"/><path class="nye-popper-streamer nye-popper-streamer-b" d="M52 33C60 25 49 19 59 11"/><path class="nye-popper-star" d="M48 14l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z"/><path class="nye-popper-string" d="M48 90q7 4 2 11"/><path class="nye-popper-tassel" d="M50 100l-3 6m3-6v7m0-7l3 6"/></g></svg>';
  card.append(greeting, resolution);
  root.append(card, button);
  layer.append(root);
  let enabled = false;
  let closed = true;
  let closeTimer = 0;
  let interval = 0;
  let previous = -1;
  let animations = [];
  let removed = false;
  const chooseResolution = () => {
    let index = Math.floor(Math.random() * resolutions.length);
    if (resolutions.length > 1 && index === previous)
      index = (index + 1) % resolutions.length;
    previous = index;
    setText(resolution, resolutions[index]);
  };
  const clearBurst = () => {
    animations.forEach((animation) => animation.cancel());
    animations = [];
    $$(".nye-popper-flight", root).forEach((piece) => piece.remove());
  };
  const closeCard = () => {
    closed = true;
    toggleClass(card, "nye-popper-open", false);
    window.clearTimeout(closeTimer);
  };
  const burst = () => {
    clearBurst();
    const colors = [
      "var(--nye-gold)",
      "var(--nye-rose)",
      "var(--nye-violet)",
      "var(--nye-cyan)",
      "var(--nye-lime)",
      "var(--nye-silver)",
    ];
    for (let index = 0; index < 51; index += 1) {
      const ribbon = index >= 46;
      const piece = createElement("i", {
        className: `nye-popper-flight ${ribbon ? "nye-popper-ribbon" : `nye-popper-confetti nye-popper-shape-${index % 3}`}`,
      });
      piece.style.setProperty(
        "--nye-piece-color",
        colors[index % colors.length],
      );
      if (ribbon)
        piece.innerHTML =
          '<svg viewBox="0 0 22 60"><path d="M2 2C18 12 0 22 16 31S5 48 20 58"/></svg>';
      root.append(piece);
      const angle = -2.65 + Math.random() * 1.3;
      const distance = 100 + Math.random() * 170;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const spin = (Math.random() - 0.5) * 1000;
      const animation = piece.animate(
        [
          {
            transform: "translate(8px, -8px) rotate(0deg) scale(.4)",
            opacity: 1,
            offset: 0,
          },
          {
            transform: `translate(${dx * 0.75}px, ${dy * 0.75}px) rotate(${spin * 0.65}deg) scale(1)`,
            opacity: 1,
            offset: 0.48,
          },
          {
            transform: `translate(${dx}px, ${dy + 120}px) rotate(${spin}deg) scale(.8)`,
            opacity: 0,
          },
        ],
        {
          duration: 1400 + Math.random() * 900,
          easing: "cubic-bezier(.12,.55,.35,1)",
          fill: "forwards",
        },
      );
      animation.onfinish = () => piece.remove();
      animations.push(animation);
    }
  };
  const openCard = () => {
    closed = false;
    setText(greeting, newYearGreeting());
    chooseResolution();
    toggleClass(card, "nye-popper-open", true);
    closeTimer = window.setTimeout(closeCard, 7000);
  };
  bindEvent(button, "click", () => {
    if (!closed) {
      closeCard();
      return;
    }
    openCard();
    if (!enabled) return;
    burst();
    const recoil = button.animate(
      [
        { transform: "translate(0) scale(1)" },
        { transform: "translate(4px, 5px) scale(.88) rotate(8deg)" },
        { transform: "translate(0) scale(1)" },
      ],
      { duration: 260, easing: "ease-out" },
    );
    animations.push(recoil);
  });
  const startWiggle = () => {
    window.clearInterval(interval);
    interval = window.setInterval(() => {
      if (!enabled || !closed) return;
      const wiggle = button.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: "rotate(-12deg) translateY(-2px)" },
          { transform: "rotate(8deg)" },
          { transform: "rotate(0deg)" },
        ],
        { duration: 700, easing: "ease-in-out" },
      );
      animations.push(wiggle);
    }, 9000);
  };
  return {
    setMotion(value) {
      enabled = Boolean(value);
      toggleClass(root, "nye-still", !enabled);
      window.clearInterval(interval);
      if (enabled) startWiggle();
      else clearBurst();
    },
    destroy() {
      if (removed) return;
      removed = true;
      window.clearInterval(interval);
      window.clearTimeout(closeTimer);
      clearBurst();
      root.remove();
    },
  };
}
