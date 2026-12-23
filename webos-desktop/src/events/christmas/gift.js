import {
  createElement,
  bindEvent,
  setText,
  $$,
} from "../../shared/domUtils.js";
import { christmasGreeting } from "./schedule.js";
import "./gift.css";

const holidayLines = [
  "Your desktop deserves a little holiday magic.",
  "May your tabs be few and your cocoa warm.",
  "A tiny gift for your very big screen.",
  "Wishing you fewer popups and more cookies.",
  "Even your cursor gets a day off today.",
  "Your files are behaving. Santa noticed.",
  "The mouse heard the sleigh bells first.",
  "May every update finish before the holidays.",
  "Your desktop is dressed for the season.",
  "Save often, snack generously, enjoy the lights.",
  "The recycle bin only wants wrapping paper today.",
  "Santa says your shortcuts are looking sharp.",
];
export function mountGift(layer) {
  const root = createElement("div", { className: "xmas-gift-root xmas-still" });
  const button = createElement("button", {
    className: "xmas-gift",
    attributes: { type: "button", "aria-label": "Open your Christmas gift" },
  });
  button.innerHTML = `<svg class="xmas-gift-art" viewBox="0 0 96 96" aria-hidden="true"><g class="xmas-gift-rays">${Array.from(
    { length: 7 },
    (_, index) => {
      const center = 48 + (index - 3) * 9;
      return `<path d="M48 45L${center - 3} 8L${center + 3} 8Z"/>`;
    },
  ).join(
    "",
  )}</g><path class="xmas-gift-box" d="M15 40h66v47H15z"/><path class="xmas-gift-side" d="M60 40h21v47H60z"/><path class="xmas-gift-ribbon" d="M43 40h10v47H43zM15 48h66v5H15z"/><path class="xmas-gift-ribbon-highlight" d="M45 41h3v45h-3zM17 49h62v2H17z"/><g class="xmas-gift-lid-group"><path class="xmas-gift-lid" d="M10 31h76v13H10z"/><path class="xmas-gift-lid-ribbon" d="M43 31h10v13H43z"/><path class="xmas-gift-snow" d="M12 31q9-9 18 0q8-8 16 0q9-10 18 0q9-8 20 0v5q-7-3-12 0q-8 5-16 0q-8-5-15 0q-10 5-18 0q-6-3-11 0z"/><path class="xmas-gift-drips" d="M23 32v8m19-8v5m23-5v9m12-9v5"/></g><path class="xmas-gift-bow-loop" d="M48 30C21 31 23 10 34 13q10 2 14 17Z"/><path class="xmas-gift-bow-loop xmas-gift-bow-loop-shade" d="M48 30C75 31 73 10 62 13q-10 2-14 17Z"/><path class="xmas-gift-bow-tail" d="M46 30L29 20l4 17 12-2zm4 0 17-10-4 17-12-2z"/><ellipse class="xmas-gift-knot" cx="48" cy="29" rx="6" ry="5"/></svg>`;
  const card = createElement("div", {
    className: "xmas-gift-card",
    attributes: { role: "status" },
  });
  const greeting = createElement("strong", { className: "xmas-gift-greeting" });
  const line = createElement("span", { className: "xmas-gift-line" });
  card.append(greeting, line);
  root.append(card, button);
  layer.append(root);
  let closeTimer = 0,
    wiggleTimer = 0,
    removeWiggleTimer = 0,
    enabled = true,
    opened = false,
    prior = -1;
  const stopWiggle = () => {
    clearInterval(wiggleTimer);
    wiggleTimer = 0;
    clearTimeout(removeWiggleTimer);
    removeWiggleTimer = 0;
    root.classList.remove("xmas-gift-wiggle");
  };
  const startWiggle = () => {
    stopWiggle();
    if (!enabled) return;
    wiggleTimer = setInterval(() => {
      if (!opened) {
        root.classList.add("xmas-gift-wiggle");
        clearTimeout(removeWiggleTimer);
        removeWiggleTimer = setTimeout(() => {
          root.classList.remove("xmas-gift-wiggle");
          removeWiggleTimer = 0;
        }, 700);
      }
    }, 9000);
  };
  const close = () => {
    opened = false;
    root.classList.remove("xmas-gift-open");
    clearTimeout(closeTimer);
    closeTimer = 0;
  };
  const burst = () => {
    for (let index = 0; index < 36; index += 1) {
      const kind = index % 3;
      const piece = createElement("i", {
        className: `xmas-gift-piece xmas-gift-piece-${kind}`,
      });
      if (kind === 2)
        piece.innerHTML = `<svg viewBox="0 0 20 20"><path d="M10 1v18M2 5l16 10M18 5L2 15M7 2l3 3 3-3M7 18l3-3 3 3M2 9l4 1-1 4M18 9l-4 1 1 4"/></svg>`;
      root.append(piece);
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const distance = 70 + Math.random() * 120;
      const duration = 1100 + Math.random() * 700;
      const animation = piece.animate(
        [
          { opacity: 1, transform: "translate(0,0) rotate(0deg)" },
          {
            opacity: 1,
            transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance - 90}px) rotate(${Math.random() * 300}deg)`,
            offset: 0.58,
          },
          {
            opacity: 0,
            transform: `translate(${Math.cos(angle) * distance * 1.1}px,${Math.sin(angle) * distance + 30}px) rotate(360deg)`,
          },
        ],
        { duration, easing: "cubic-bezier(.2,.7,.3,1)" },
      );
      animation.onfinish = () => piece.remove();
    }
  };
  bindEvent(button, "click", () => {
    if (opened) {
      close();
      return;
    }
    opened = true;
    let choice = Math.floor(Math.random() * holidayLines.length);
    if (choice === prior) choice = (choice + 1) % holidayLines.length;
    prior = choice;
    setText(greeting, christmasGreeting());
    setText(line, holidayLines[choice]);
    root.classList.add("xmas-gift-open");
    if (enabled) burst();
    clearTimeout(closeTimer);
    closeTimer = setTimeout(close, 7000);
  });
  startWiggle();
  return {
    setMotion(value) {
      enabled = Boolean(value);
      root.classList.toggle("xmas-still", !enabled);
      if (enabled) startWiggle();
      else stopWiggle();
    },
    destroy() {
      clearTimeout(closeTimer);
      stopWiggle();
      $$(".xmas-gift-piece", root).forEach((piece) => {
        piece.getAnimations().forEach((animation) => animation.cancel());
        piece.remove();
      });
      root.remove();
    },
  };
}
