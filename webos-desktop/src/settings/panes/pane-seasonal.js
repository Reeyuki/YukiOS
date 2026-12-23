import "../../styles/seasonalPane.css";
import { $, $$, bindEvent, toggleClass, setText } from "../../framework.js";
import {
  getEventMode,
  setEventMode,
  areEventsEnabled,
  setEventsEnabled,
  getActiveEvent,
} from "../../events/seasonalEvents.js";
import { SEASONAL_EVENTS } from "../../events/eventRegistry.js";

const burstArt = (x, y, radius, color) =>
  `<g transform="translate(${x} ${y})" stroke="var(${color})" stroke-width="3" stroke-linecap="round">${Array.from({ length: 16 }, (entry, index) => `<path transform="rotate(${index * 22.5})" d="M0 ${-radius * 0.35}V${-radius}"/>`).join("")}</g>`;

const towerArt = (index) => {
  const x = index * 50;
  const top = 128 + ((index * 53) % 74);
  const windows = Array.from({ length: 6 }, (entry, cell) => {
    const isLit = (index * 7 + cell * 5) % 3 !== 0;
    return isLit
      ? `<rect x="${x + 10 + (cell % 2) * 16}" y="${top + 10 + Math.floor(cell / 2) * 16}" width="7" height="8" fill="var(--nye-window)"/>`
      : "";
  }).join("");
  return `<path d="M${x} ${top}H${x + 42}V240H${x}Z" fill="var(--nye-city-near)"/>${windows}`;
};

const newYearArt = `<svg viewBox="0 0 960 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="960" height="240" fill="var(--nye-sky)"/>${burstArt(150, 70, 56, "--nye-gold")}${burstArt(330, 44, 36, "--nye-cyan")}${burstArt(640, 50, 42, "--nye-rose")}${burstArt(820, 78, 60, "--nye-violet")}${Array.from({ length: 20 }, (entry, index) => towerArt(index)).join("")}</svg>`;

const balloonArt = (x, y, color) =>
  `<g transform="translate(${x} ${y})"><path d="M0 34q-8 22 0 40t0 36" fill="none" stroke="var(--bday-cream)" stroke-width="2"/><ellipse rx="27" ry="33" fill="var(--bday-${color})"/><path d="M-15-8q3-14 13-17" fill="none" stroke="var(--bday-white)" stroke-width="5" stroke-linecap="round"/></g>`;

const tierArt = (y, width, color) =>
  `<rect x="${480 - width / 2}" y="${y}" width="${width}" height="44" rx="8" fill="var(--bday-${color})"/><path d="M${480 - width / 2} ${y + 8}q${width / 8} 22 ${width / 4} 0t${width / 4} 0t${width / 4} 0t${width / 4} 0v-4q0-8-8-8h${16 - width}q-8 0-8 8z" fill="var(--bday-white)"/>`;

const birthdayArt = `<svg viewBox="0 0 960 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="960" height="240" fill="var(--bday-sky)"/><path d="M0 178Q180 128 390 172T760 158T960 170V240H0Z" fill="var(--bday-hill-far)"/><path d="M0 208Q220 168 470 206T960 194V240H0Z" fill="var(--bday-hill-mid)"/>${balloonArt(110, 74, "pink")}${balloonArt(190, 104, "lemon")}${balloonArt(270, 62, "mint")}${balloonArt(700, 66, "sky-blue")}${balloonArt(785, 106, "lilac")}${balloonArt(860, 70, "pink")}${tierArt(186, 210, "pink")}${tierArt(146, 150, "mint")}${tierArt(106, 94, "lilac")}<path d="M475 78h10v28h-10z" fill="var(--bday-cherry)"/><path d="M480 74q-10-10 0-26 10 16 0 26z" fill="var(--bday-flame)"/></svg>`;

const strips = {
  newyear: newYearArt,
  birthday: birthdayArt,
  christmas: `<svg viewBox="0 0 960 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="960" height="240" fill="var(--xmas-night)"/><circle cx="735" cy="55" r="37" fill="var(--xmas-amber)"/><path d="M0 150 Q180 95 360 158T700 130T960 144V240H0Z" fill="var(--xmas-hill-far)"/><path d="M0 185 Q190 130 390 190T760 168T960 188V240H0Z" fill="var(--xmas-hill-mid)"/><path d="M0 210 Q230 170 470 215T960 200V240H0Z" fill="var(--xmas-snow)"/>${Array.from({ length: 7 }, (_, i) => `<g transform="translate(${55 + i * 105} ${190 + (i % 3) * 3})"><path d="M0-75L-30-25H-14L-39 10H-18L-45 39H45L18 10H39L14-25H30Z" fill="var(--xmas-pine-dark)"/><path d="M0-75L-23-37H-12L-30-8H-15L-36 25H-20L-40 39H0Z" fill="var(--xmas-pine-light)"/></g>`).join("")}<path d="M423 161h110v62H423Z" fill="var(--xmas-wood-dark)"/><path d="M410 165l67-50 68 50Z" fill="var(--xmas-red)"/><rect x="440" y="177" width="20" height="18" fill="var(--xmas-window-glow)"/><rect x="492" y="177" width="20" height="18" fill="var(--xmas-window-glow)"/>${Array.from({ length: 20 }, (_, i) => `<circle cx="${(i * 137 + 31) % 960}" cy="${(i * 47 + 16) % 145}" r="${(i % 3) + 1}" fill="var(--xmas-snow)" opacity=".8"/>`).join("")}</svg>`,
  halloween: `<svg viewBox="0 0 960 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="960" height="240" fill="var(--hween-sky)"/><circle cx="730" cy="55" r="47" fill="var(--hween-moon)"/><circle cx="713" cy="41" r="47" fill="var(--hween-moon-shade)"/><path d="M0 159Q190 111 380 166T720 146T960 160V240H0Z" fill="var(--hween-hill-far)"/><path d="M0 194Q210 146 420 199T780 175T960 193V240H0Z" fill="var(--hween-hill-mid)"/><path d="M0 218Q200 183 450 220T960 207V240H0Z" fill="var(--hween-hill-near)"/><path d="M415 164V98l28 20V82l30 24 27-23 31 26 25-18v73Z" fill="var(--hween-ink)"/><path d="M402 164l98-53 101 53Z" fill="var(--hween-ink)"/><rect x="435" y="128" width="16" height="21" fill="var(--hween-flame)"/><rect x="523" y="128" width="16" height="21" fill="var(--hween-flame)"/><path d="M168 173q-8-50 2-89m0 30-30-24m30 43 31-32m-31 9 17-35" fill="none" stroke="var(--hween-ink)" stroke-width="7"/><path d="M88 88q18-22 36 0l-18-6-18 6m225-28q18-22 36 0l-18-6-18 6m360 7q18-22 36 0l-18-6-18 6m130 35q18-22 36 0l-18-6-18 6m65-49q18-22 36 0l-18-6-18 6" fill="var(--hween-ink)"/><g fill="var(--hween-stone)"><path d="M250 194v-18q0-17 14-17t14 17v18Z"/><path d="M310 202v-18q0-17 14-17t14 17v18Z"/><path d="M680 194v-18q0-17 14-17t14 17v18Z"/><path d="M740 202v-18q0-17 14-17t14 17v18Z"/></g><g fill="var(--hween-pumpkin)"><path d="M350 203q-4-20 13-23 17-4 20 6 8-10 23-3 14 8 8 20Z"/><path d="M575 210q-4-20 13-23 17-4 20 6 8-10 23-3 14 8 8 20Z"/><path d="M830 200q-4-20 13-23 17-4 20 6 8-10 23-3 14 8 8 20Z"/></g></svg>`,
};

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );

export default {
  id: "seasonal-events",
  group: "Appearance",
  title: "Seasonal Events",
  icon: "fas fa-snowflake",
  order: 20,
  render() {
    return `<div id="seasonal-events" class="settings-category-pane seasonal-pane"><div class="settings-category-header">Seasonal Events</div><div class="settings-card"><div class="settings-row"><div class="settings-label-group"><div class="settings-label-title">Seasonal decorations</div><div class="settings-label-desc">Turn every seasonal event off or back on</div></div><label class="settings-toggle"><input type="checkbox" data-seasonal-master aria-label="Seasonal decorations" /><span class="settings-track"><span class="settings-thumb"></span></span></label></div></div><div class="seasonal-pane-status" aria-live="polite"></div>${SEASONAL_EVENTS.map(
      (event) =>
        `<section class="seasonal-pane-event" data-event-block="${escapeHtml(event.id)}"><div class="seasonal-pane-banner"><div class="seasonal-pane-art">${strips[event.id] || ""}</div><div class="seasonal-pane-greeting">${escapeHtml(event.greeting())}</div></div><div class="settings-card"><div class="settings-row"><div class="settings-label-group"><div class="settings-label-title">${escapeHtml(event.name)}</div><div class="settings-label-desc">${escapeHtml(`${event.description}, ${event.dates}`)}</div></div><div class="seasonal-pane-segment">${[
          ["auto", "fa-calendar", "Auto"],
          ["on", event.icon, "On"],
          ["off", "fa-ban", "Off"],
        ]
          .map(
            ([mode, icon, label]) =>
              `<button type="button" data-event="${escapeHtml(event.id)}" data-mode="${mode}" aria-pressed="false"><i class="fas ${escapeHtml(icon)}" aria-hidden="true"></i><span>${label}</span></button>`,
          )
          .join("")}</div></div></div></section>`,
    ).join("")}</div>`;
  },
  bind(rootEl) {
    const master = $("[data-seasonal-master]", rootEl);
    const status = $(".seasonal-pane-status", rootEl);
    const refresh = () => {
      const enabled = areEventsEnabled();
      master.checked = enabled;
      $$("[data-event-block]", rootEl).forEach((block) =>
        toggleClass(block, "seasonal-pane-dimmed", !enabled),
      );
      $$("[data-event]", rootEl).forEach((button) => {
        const active =
          getEventMode(button.dataset.event) === button.dataset.mode;
        button.setAttribute("aria-pressed", String(active));
        toggleClass(button, "seasonal-pane-active", active);
      });
      const activeEvent = enabled ? getActiveEvent() : null;
      setText(
        status,
        activeEvent ? `${activeEvent.name} is showing` : "No event is showing",
      );
    };
    bindEvent(master, "change", () => {
      setEventsEnabled(master.checked);
      refresh();
    });
    $$("[data-event]", rootEl).forEach((button) =>
      bindEvent(button, "click", () => {
        setEventMode(button.dataset.event, button.dataset.mode);
        refresh();
      }),
    );
    refresh();
  },
};
