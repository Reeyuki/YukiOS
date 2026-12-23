import "./wishCake.css";
import {
  createElement,
  bindEvent,
  setText,
  toggleClass,
} from "../../shared/domUtils.js";
import { birthdayGreeting } from "./schedule.js";

const wishes = [
  "Wish granted: one bug fixed itself.",
  "Your wish is compiling.",
  "Make a wish. Blankets count.",
  "The cake is real this time.",
  "Wish saved to Documents.",
  "Another year, still no blue screen.",
  "Your wish passed code review.",
  "The cat already wished for tuna.",
  "Wish queued behind three others.",
  "Thanks for spending the day here.",
  "Sprinkles improve performance. Probably.",
  "The candle relights. Wish twice.",
];

export function mountWishCake(layer) {
  const root = createElement("div", { className: "bday-wish-root" });
  const button = createElement("button", {
    className: "bday-wish-button",
    attributes: {
      type: "button",
      "aria-label": "Blow out the birthday candle",
    },
  });
  const card = createElement("div", {
    className: "bday-wish-card",
    attributes: { role: "status" },
  });
  const strong = createElement("strong", {
    className: "bday-wish-greeting",
    text: birthdayGreeting(),
  });
  const message = createElement("span", { className: "bday-wish-message" });
  let closeTimer = 0;
  let hopTimer = 0;
  let hopEnd = 0;
  let motion = false;
  let destroyed = false;
  let lastWish = -1;
  let flying = [];
  const svg = `<svg viewBox="0 0 96 96" aria-hidden="true"><ellipse cx="48" cy="87" rx="31" ry="5" fill="var(--bday-night)" opacity=".35"/><path d="M20 49h56l-6 34H26z" fill="var(--bday-pink-dark)"/><path d="M24 51h48l-5 29H29z" fill="var(--bday-pink)"/><path d="M32 52l2 27m10-27v28m10-28v28m10-28-2 27" stroke="var(--bday-cream)" stroke-width="2" opacity=".65"/><path d="M20 49q2-5 7-5h42q6 0 7 5l-4 5H24z" fill="var(--bday-cream-shade)"/><path d="M20 48q-2-8 6-10 0-9 10-9 3-10 12-7 8-9 15-1 11-1 11 10 8 4 4 13-2 5-8 6H26q-5 0-6-2" fill="var(--bday-cream)"/><path d="M26 39q4-6 10-4m7-8q5-5 10 0m5 11q8-5 13 0" fill="none" stroke="var(--bday-white)" stroke-width="3" stroke-linecap="round" opacity=".75"/><path d="M31 37l2 4m10-13 2 4m14 9 2 4m7-17 2 4" stroke="var(--bday-pink-dark)" stroke-width="2" stroke-linecap="round"/><circle cx="36" cy="35" r="2" fill="var(--bday-mint)"/><circle cx="56" cy="31" r="2" fill="var(--bday-lemon)"/><circle cx="66" cy="39" r="2" fill="var(--bday-lilac)"/><circle cx="48" cy="17" r="13" fill="var(--bday-lemon)" opacity=".18" class="bday-wish-halo"/><path d="M44 18h8v23h-8z" fill="var(--bday-lemon)"/><path d="M44 22h8v4h-8m0 8h8v4h-8" fill="var(--bday-pink-dark)"/><g class="bday-wish-flame"><path class="bday-wish-outer" d="M48 4q10 10 4 16-4 4-8 0-6-6 4-16" fill="var(--bday-flame)"/><path class="bday-wish-inner" d="M48 10q5 6 2 9-2 2-4 0-3-3 2-9" fill="var(--bday-lemon)"/><circle class="bday-wish-core" cx="48" cy="17" r="2" fill="var(--bday-white)"/><path class="bday-wish-flickering" d="M48 2q3 4 1 7" fill="none" stroke="var(--bday-white)" stroke-width="1.5" stroke-linecap="round"/></g><g class="bday-wish-smoke" fill="none" stroke="var(--bday-white)" stroke-width="2" stroke-linecap="round"><path d="M48 8q-6-6 0-9t0-6"/><path d="M48 6q6-4 2-8"/></g><circle cx="64" cy="27" r="6" fill="var(--bday-cherry)"/><circle cx="62" cy="25" r="1.6" fill="var(--bday-white)"/><path d="M64 21q0-7 6-8" fill="none" stroke="var(--bday-mint-dark)" stroke-width="2"/></svg>`;
  button.innerHTML = svg;
  card.append(strong, message);
  root.append(button, card);
  layer.append(root);
  const stopHop = () => {
    if (hopTimer) clearTimeout(hopTimer);
    if (hopEnd) clearTimeout(hopEnd);
    hopTimer = 0;
    hopEnd = 0;
    toggleClass(root, "bday-wish-hop", false);
  };
  const clearFlying = () => {
    flying.forEach((piece) => piece.remove());
    flying = [];
  };
  const burst = () => {
    const shapes = ["✦", "♥", "•", "✧"];
    for (let index = 0; index < 34; index += 1) {
      const piece = createElement("span", {
        className: "bday-wish-piece",
        text: shapes[index % shapes.length],
      });
      root.append(piece);
      flying.push(piece);
      const angle = Math.random() * 1.15 - 0.95;
      const distance = 48 + Math.random() * 130;
      const duration = 1200 + Math.random() * 800;
      const fall = distance * 1.4;
      const animation = piece.animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          {
            transform: `translate(${Math.sin(angle) * distance}px, ${-Math.cos(angle) * distance}px) rotate(${Math.random() * 500 - 250}deg)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(${Math.sin(angle) * distance * 1.2}px, ${fall - distance}px) rotate(${Math.random() * 720 - 360}deg)`,
            opacity: 0,
          },
        ],
        { duration, easing: "cubic-bezier(.15,.65,.25,1)" },
      );
      animation.onfinish = () => {
        piece.remove();
        flying = flying.filter((item) => item !== piece);
      };
    }
  };
  const closeCard = () => {
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = 0;
    toggleClass(card, "bday-wish-open", false);
    toggleClass(root, "bday-wish-out", false);
    root.classList.add("bday-wish-flash");
    setTimeout(() => root.classList.remove("bday-wish-flash"), 450);
  };
  const openCard = () => {
    if (card.classList.contains("bday-wish-open")) {
      closeCard();
      return;
    }
    let next = Math.floor(Math.random() * wishes.length);
    if (next === lastWish)
      next =
        (next + 1 + Math.floor(Math.random() * (wishes.length - 1))) %
        wishes.length;
    lastWish = next;
    setText(strong, birthdayGreeting());
    setText(message, wishes[next]);
    toggleClass(card, "bday-wish-open", true);
    toggleClass(root, "bday-wish-out", true);
    if (motion) burst();
    closeTimer = setTimeout(closeCard, 7000);
  };
  bindEvent(button, "click", openCard);
  const scheduleHop = () => {
    if (!motion || destroyed) return;
    hopTimer = setTimeout(() => {
      if (!card.classList.contains("bday-wish-open")) {
        toggleClass(root, "bday-wish-hop", true);
        hopEnd = setTimeout(
          () => toggleClass(root, "bday-wish-hop", false),
          700,
        );
      }
      scheduleHop();
    }, 9000);
  };
  const setMotion = (enabled) => {
    motion = Boolean(enabled);
    toggleClass(root, "bday-still", !motion);
    stopHop();
    if (!motion) clearFlying();
    else scheduleHop();
  };
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    stopHop();
    if (closeTimer) clearTimeout(closeTimer);
    clearFlying();
    root.remove();
  };
  setMotion(false);
  return { setMotion, destroy };
}
