import {
  createElement,
  bindEvent,
  setText,
  $$,
} from "../../shared/domUtils.js";
import { halloweenGreeting } from "./schedule.js";
import "./treat.css";

const treatLines = [
  "Your cookies downloaded successfully.",
  "A sweet patch for your desktop.",
  "Your tabs earned a tiny snack.",
  "The mouse says you are delightful.",
  "Cache cleared, candy acquired.",
  "Your files passed the vibe check.",
  "A sugar boost for your cursor.",
  "The update brought treats.",
  "Your desktop is frightfully tidy.",
  "The recycle bin requests chocolate.",
  "A little candy for your big ideas.",
  "Your keyboard has excellent taste.",
];
const trickLines = [
  "Your cursor is now mildly haunted.",
  "A ghost reordered your invisible files.",
  "Your desktop whispered boo.",
  "The mouse moved. Probably.",
  "One tab is pretending to be a bat.",
  "Your wallpaper blinked first.",
  "A ghost hid your imaginary cookies.",
  "The computer said boo in binary.",
];

export function mountTreat(layer) {
  const root = createElement("div", {
    className: "hween-treat-root hween-still",
  });
  const button = createElement("button", {
    className: "hween-treat",
    attributes: { type: "button", "aria-label": "Trick or treat" },
  });
  button.innerHTML = `<svg viewBox="0 0 96 96" aria-hidden="true"><path class="hween-handle" d="M25 48C18 4 78 4 71 48"/><path class="hween-candy" d="M20 42l-7-5 1 10zm57 0 7-5-1 10z"/><path class="hween-candy" d="M34 38l-5-8 11 2 4 8zm29 0 5-8-11 2-4 8z"/><path class="hween-corn" d="M51 40l-9-15 17 2 10 13z"/><path class="hween-rib" d="M27 44q-9 24 3 39m12-41q-7 26 1 43m13-43q-4 25 0 43m13-41q0 25-7 39"/><path class="hween-body" d="M48 33c-21 0-34 12-34 31 0 18 13 27 34 27s34-9 34-27c0-19-13-31-34-31z"/><path class="hween-rib hween-rib-front" d="M31 40q-11 25 0 43m34-43q11 25 0 43"/><path class="hween-face" d="M29 59l11 13 9-13zm38 0L56 72l-9-13z"/><path class="hween-mouth" d="M40 76q8 8 16 0"/><path class="hween-stem" d="M45 34q-3-12 7-17 9 7 1 17z"/><path class="hween-glow" d="M34 63l6 7 5-7zm28 0-6 7-5-7zM44 77q4 4 8 0"/></svg>`;
  const card = createElement("div", {
    className: "hween-card",
    attributes: { role: "status" },
  });
  const greeting = createElement("strong", { className: "hween-greeting" });
  const line = createElement("span", { className: "hween-line" });
  card.append(greeting, line);
  root.append(card, button);
  layer.append(root);
  let enabled = false,
    opened = false,
    closeTimer = 0,
    hopTimer = 0,
    priorTreat = -1,
    priorTrick = -1;
  const clear = () => {
    clearTimeout(closeTimer);
    closeTimer = 0;
  };
  const close = () => {
    opened = false;
    root.classList.remove("hween-open");
    clear();
  };
  const pick = (lines, prior) => {
    let choice = Math.floor(Math.random() * lines.length);
    if (choice === prior) choice = (choice + 1) % lines.length;
    return choice;
  };
  const burst = () => {
    for (let index = 0; index < 34; index += 1) {
      const kind = index % 3;
      const piece = createElement("i", {
        className: `hween-piece hween-piece-${kind}`,
      });
      if (kind === 0)
        piece.innerHTML = `<svg viewBox="0 0 24 18"><path d="M5 3L1 1v16l4-2h14l4 2V1l-4 2z"/><path d="M7 4h10v10H7z"/></svg>`;
      root.append(piece);
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7,
        distance = 70 + Math.random() * 130,
        duration = 1200 + Math.random() * 650;
      const animation = piece.animate(
        [
          { opacity: 1, transform: "translate(0,0) rotate(0deg)" },
          {
            opacity: 1,
            transform: `translate(${Math.cos(angle) * distance}px,${-70 - Math.random() * 80}px) rotate(${Math.random() * 280}deg)`,
            offset: 0.55,
          },
          {
            opacity: 0,
            transform: `translate(${Math.cos(angle) * distance * 1.1}px,${distance * 0.45}px) rotate(360deg)`,
          },
        ],
        { duration, easing: "cubic-bezier(.2,.7,.3,1)" },
      );
      animation.onfinish = () => piece.remove();
    }
  };
  const trick = () => {
    const ghost = createElement("div", { className: "hween-ghost" });
    ghost.innerHTML = `<svg viewBox="0 0 64 72"><path d="M8 63V31C8 14 18 5 32 5s24 9 24 26v32l-9-7-8 8-8-8-8 8-7-7z"/><circle cx="24" cy="31" r="3"/><circle cx="40" cy="31" r="3"/><path d="M27 42q5 6 10 0"/></svg>`;
    root.append(ghost);
    const animation = ghost.animate(
      [
        { opacity: 0, transform: "translate(-50%,0) scale(.3)" },
        {
          opacity: 1,
          transform: "translate(-50%,-70px) scale(1.4) rotate(8deg)",
          offset: 0.55,
        },
        {
          opacity: 0,
          transform: "translate(-50%,-90px) scale(1.55) rotate(-8deg)",
        },
      ],
      { duration: 1600, easing: "ease-out" },
    );
    animation.onfinish = () => ghost.remove();
    for (let index = 0; index < 8; index += 1) {
      const bat = createElement("i", { className: "hween-bat" });
      root.append(bat);
      bat.animate(
        [
          { opacity: 1, transform: "translate(0,0)" },
          {
            opacity: 0,
            transform: `translate(${(index - 4) * 32}px,${-55 - Math.random() * 45}px)`,
          },
        ],
        { duration: 1300 + index * 20 },
      ).onfinish = () => bat.remove();
    }
  };
  bindEvent(button, "click", () => {
    if (opened) {
      close();
      return;
    }
    opened = true;
    const isTrick = Math.random() < 0.25;
    const lines = isTrick ? trickLines : treatLines;
    const choice = pick(lines, isTrick ? priorTrick : priorTreat);
    if (isTrick) priorTrick = choice;
    else priorTreat = choice;
    setText(greeting, halloweenGreeting());
    setText(line, lines[choice]);
    root.classList.add("hween-open");
    if (enabled) {
      if (isTrick) trick();
      else burst();
    }
    clear();
    closeTimer = setTimeout(close, 7000);
  });
  const startHop = () => {
    clearTimeout(hopTimer);
    hopTimer = 0;
    if (!enabled) return;
    hopTimer = setInterval(() => {
      if (!opened) {
        root.classList.add("hween-hop");
        setTimeout(() => root.classList.remove("hween-hop"), 700);
      }
    }, 9000);
  };
  return {
    setMotion(value) {
      enabled = Boolean(value);
      root.classList.toggle("hween-still", !enabled);
      if (enabled) startHop();
      else {
        clearTimeout(hopTimer);
        hopTimer = 0;
        root.classList.remove("hween-hop");
        $$(".hween-piece, .hween-ghost, .hween-bat", root).forEach((node) => {
          node.getAnimations().forEach((animation) => animation.cancel());
          node.remove();
        });
      }
    },
    destroy() {
      clear();
      clearTimeout(hopTimer);
      $$(".hween-piece, .hween-ghost, .hween-bat", root).forEach((node) => {
        node.getAnimations().forEach((animation) => animation.cancel());
        node.remove();
      });
      root.remove();
    },
  };
}
