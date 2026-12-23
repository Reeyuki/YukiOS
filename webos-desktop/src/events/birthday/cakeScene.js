import "./cakeScene.css";
import { createElement, toggleClass } from "../../shared/domUtils.js";
import { candyPropsArt } from "./candyProps.js";
import { getBirthdayAge } from "./schedule.js";

const CANDLE_SPACING = 46;

const flameArt = (x) =>
  `<path d="M${x} 4v-9" stroke="var(--bday-chocolate)" stroke-width="3" stroke-linecap="round"/><g class="bday-cake-flame"><path d="M${x} -2q-14-13 0-33 14 20 0 33z" fill="var(--bday-flame)"/><path d="M${x} -4q-8-9 0-20 8 11 0 20z" fill="var(--bday-lemon)"/><ellipse cx="${x}" cy="-9" rx="3" ry="5" fill="var(--bday-white)"/></g>`;

function candlesArt() {
  const digits = String(getBirthdayAge()).split("");
  const start = 160 - ((digits.length - 1) * CANDLE_SPACING) / 2;
  return digits
    .map((digit, index) => {
      const x = start + index * CANDLE_SPACING;
      return `<text x="${x}" y="58" text-anchor="middle" font-family="system-ui, sans-serif" font-size="72" font-weight="900" stroke="var(--bday-ink)" stroke-width="5" paint-order="stroke" fill="url(#bday-cake-candle)">${digit}</text>${flameArt(x)}`;
    })
    .join("");
}

const cakeArt = () =>
  `<svg viewBox="0 0 320 400" role="img" aria-label="Birthday cake" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bday-cake-glass" x1="0" x2="1"><stop stop-color="var(--bday-white)" stop-opacity=".1"/><stop offset=".48" stop-color="var(--bday-white)" stop-opacity=".8"/><stop offset="1" stop-color="var(--bday-lilac)" stop-opacity=".25"/></linearGradient><linearGradient id="bday-cake-cream" x1="0" x2="1"><stop stop-color="var(--bday-cream)"/><stop offset=".7" stop-color="var(--bday-cream-shade)"/><stop offset="1" stop-color="var(--bday-cream)"/></linearGradient><linearGradient id="bday-cake-pink" x1="0" x2="1"><stop stop-color="var(--bday-pink)"/><stop offset=".72" stop-color="var(--bday-pink-dark)"/><stop offset="1" stop-color="var(--bday-pink)"/></linearGradient><linearGradient id="bday-cake-mint" x1="0" x2="1"><stop stop-color="var(--bday-mint)"/><stop offset=".7" stop-color="var(--bday-mint-dark)"/><stop offset="1" stop-color="var(--bday-mint)"/></linearGradient><linearGradient id="bday-cake-candle" x2="0" y2=".25" spreadMethod="repeat"><stop offset=".5" stop-color="var(--bday-cherry)"/><stop offset=".5" stop-color="var(--bday-white)"/></linearGradient><radialGradient id="bday-cake-halo-fill"><stop stop-color="var(--bday-lemon)"/><stop offset="1" stop-color="var(--bday-flame)" stop-opacity="0"/></radialGradient></defs><ellipse cx="160" cy="371" rx="145" ry="17" fill="var(--bday-ink)" opacity=".28"/><path d="M34 345 Q160 326 286 345 L270 365 Q160 382 50 365Z" fill="url(#bday-cake-glass)" stroke="var(--bday-white)" stroke-opacity=".8" stroke-width="3"/><ellipse cx="160" cy="345" rx="126" ry="20" fill="var(--bday-white)" fill-opacity=".22" stroke="var(--bday-white)" stroke-width="3"/><path d="M76 333 Q160 320 244 333 L231 345 Q160 358 89 345Z" fill="url(#bday-cake-glass)"/><path d="M120 313 Q160 303 200 313 L214 334 Q160 347 106 334Z" fill="url(#bday-cake-glass)" stroke="var(--bday-white)" stroke-opacity=".7" stroke-width="2"/><ellipse cx="160" cy="313" rx="42" ry="9" fill="var(--bday-white)" fill-opacity=".5"/><rect x="30" y="193" width="260" height="131" rx="18" fill="url(#bday-cake-cream)"/><ellipse cx="160" cy="193" rx="130" ry="29" fill="var(--bday-cream)"/><path d="M30 194 Q44 178 59 191 Q73 207 85 189 Q101 176 115 194 Q130 210 143 190 Q158 175 173 193 Q190 210 203 188 Q218 176 232 195 Q250 210 265 188 Q279 181 290 195 L290 213 Q277 219 267 206 Q251 228 235 208 Q218 193 204 211 Q189 230 172 208 Q158 194 145 211 Q129 229 114 207 Q99 191 85 211 Q70 230 57 208 Q43 196 30 213Z" fill="var(--bday-white)"/><path d="M30 213 Q43 196 57 208 Q70 230 85 211 Q99 191 114 207 Q129 229 145 211 Q158 194 172 208 Q189 230 204 211 Q218 193 235 208 Q251 228 267 206 Q277 219 290 213" fill="none" stroke="var(--bday-white)" stroke-width="3"/><rect x="65" y="119" width="190" height="94" rx="15" fill="url(#bday-cake-pink)"/><ellipse cx="160" cy="119" rx="95" ry="22" fill="var(--bday-pink)"/><path d="M65 120 Q77 106 90 119 Q104 137 116 118 Q130 102 144 120 Q158 138 171 117 Q187 103 200 120 Q216 139 229 116 Q242 106 255 120 L255 136 Q244 141 231 130 Q216 151 200 131 Q187 116 172 134 Q158 152 144 132 Q130 116 116 135 Q102 153 88 132 Q76 124 65 136Z" fill="var(--bday-white)"/><path d="M65 136 Q76 124 88 132 Q102 153 116 135 Q130 116 144 132 Q158 152 172 134 Q187 116 200 131 Q216 151 231 130 Q244 141 255 136" fill="none" stroke="var(--bday-white)" stroke-width="3"/><rect x="100" y="62" width="120" height="72" rx="13" fill="url(#bday-cake-mint)"/><ellipse cx="160" cy="62" rx="60" ry="17" fill="var(--bday-mint)"/><path d="M100 63 Q111 50 121 62 Q133 77 143 61 Q154 48 164 63 Q176 78 187 61 Q199 49 209 63 Q215 68 220 63 L220 77 Q211 82 202 72 Q190 89 178 72 Q166 60 155 76 Q143 91 131 73 Q116 64 100 77Z" fill="var(--bday-white)"/><path d="M100 77 Q116 64 131 73 Q143 91 155 76 Q166 60 178 72 Q190 89 202 72 Q211 82 220 77" fill="none" stroke="var(--bday-white)" stroke-width="3"/><g fill="var(--bday-cream)" stroke="var(--bday-white)" stroke-width="2"><circle cx="45" cy="319" r="5"/><circle cx="63" cy="322" r="5"/><circle cx="82" cy="324" r="5"/><circle cx="102" cy="326" r="5"/><circle cx="122" cy="327" r="5"/><circle cx="142" cy="328" r="5"/><circle cx="162" cy="328" r="5"/><circle cx="182" cy="327" r="5"/><circle cx="202" cy="326" r="5"/><circle cx="222" cy="324" r="5"/><circle cx="242" cy="322" r="5"/><circle cx="260" cy="319" r="5"/><circle cx="79" cy="209" r="4"/><circle cx="102" cy="212" r="4"/><circle cx="125" cy="214" r="4"/><circle cx="148" cy="215" r="4"/><circle cx="171" cy="215" r="4"/><circle cx="194" cy="214" r="4"/><circle cx="217" cy="212" r="4"/><circle cx="239" cy="209" r="4"/></g><g stroke-linecap="round" stroke-width="4"><path d="M86 244l9-7" stroke="var(--bday-lemon)"/><path d="M111 270l9 7" stroke="var(--bday-lilac)"/><path d="M137 236l8 7" stroke="var(--bday-mint)"/><path d="M211 250l-9 7" stroke="var(--bday-cherry)"/><path d="M236 278l-8-7" stroke="var(--bday-sky-blue)"/><path d="M75 294l9-5" stroke="var(--bday-lemon)"/><path d="M241 231l-8 6" stroke="var(--bday-lilac)"/><path d="M151 292l8 5" stroke="var(--bday-cherry)"/><path d="M181 234l-8 6" stroke="var(--bday-mint)"/></g><g fill="var(--bday-lemon)"><path d="M90 150l4 7 8 1-6 5 2 8-8-4-7 4 1-8-6-5 8-1Z"/><path d="M230 154l4 7 8 1-6 5 2 8-8-4-7 4 1-8-6-5 8-1Z"/><path d="M119 287l3 5 6 1-5 4 1 6-5-3-5 3 1-6-4-4 6-1Z"/></g><g fill="none" stroke="var(--bday-cherry)" stroke-width="2"><path d="M48 191q-4-20 9-25M57 191q-1-18 9-21"/><circle cx="49" cy="195" r="8" fill="var(--bday-cherry)"/><circle cx="67" cy="195" r="8" fill="var(--bday-cherry)"/><path d="M49 191q5-6 7 0M67 191q5-6 7 0" stroke="var(--bday-white)"/></g><g fill="var(--bday-lilac)"><path d="M82 187q9-12 18 0-9 12-18 0ZM220 187q9-12 18 0-9 12-18 0Z"/></g><g fill="var(--bday-mint)"><circle cx="100" cy="187" r="4"/><circle cx="220" cy="187" r="4"/></g><rect x="112" y="157" width="96" height="43" rx="8" fill="var(--bday-cream)" stroke="var(--bday-cream-shade)" stroke-width="2"/><path d="M112 165q0-8 8-8h80q8 0 8 8v7h-96Z" fill="var(--bday-lilac)"/><circle cx="122" cy="165" r="2.5" fill="var(--bday-cherry)"/><circle cx="131" cy="165" r="2.5" fill="var(--bday-lemon)"/><circle cx="140" cy="165" r="2.5" fill="var(--bday-mint)"/><text x="160" y="190" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="var(--bday-ink)">YukiOS</text><ellipse class="bday-cake-halo" cx="160" cy="-10" rx="62" ry="50" fill="url(#bday-cake-halo-fill)"/>${candlesArt()}<path d="M111 99q15-18 29-2M199 98q10-12 19-2" fill="none" stroke="var(--bday-white)" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>`;

export function mountCakeScene(layer) {
  const root = createElement("div", { className: "bday-cake-root bday-still" });
  const landscape = createElement("div", {
    className: "bday-cake-landscape",
    html: `<svg viewBox="0 0 1600 200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 105Q120 55 250 95T510 82T790 101T1080 70T1350 95T1600 62V200H0Z" fill="var(--bday-hill-far)"/><path d="M0 132Q170 82 330 121T650 109T940 128T1270 98T1600 121V200H0Z" fill="var(--bday-hill-mid)"/><path d="M0 157Q150 119 340 148T710 135T1050 157T1370 126T1600 145V200H0Z" fill="var(--bday-hill-near)"/><path d="M0 105Q120 55 250 95T510 82T790 101T1080 70T1350 95T1600 62M0 132Q170 82 330 121T650 109T940 128T1270 98T1600 121M0 157Q150 119 340 148T710 135T1050 157T1370 126T1600 145" fill="none" stroke="var(--bday-white)" stroke-opacity=".7" stroke-width="3"/></svg>`,
  });
  const cake = createElement("div", {
    className: "bday-cake-hero",
    html: cakeArt(),
  });
  const stars = createElement("div", {
    className: "bday-cake-stars",
    html: `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">${Array.from(
      { length: 12 },
      (entry, index) => {
        const x = 60 + index * 79;
        const y = 28 + (index % 4) * 31;
        const size = 5 + (index % 4);
        return `<path class="bday-cake-star" d="M${x} ${y - size}Q${x + 2} ${y - 2} ${x + size} ${y}Q${x + 2} ${y + 2} ${x} ${y + size}Q${x - 2} ${y + 2} ${x - size} ${y}Q${x - 2} ${y - 2} ${x} ${y - size}Z" fill="var(--bday-white)"/>`;
      },
    ).join("")}</svg>`,
  });
  const props = createElement("div", {
    className: "bday-cake-props",
    html: candyPropsArt(),
  });
  root.append(landscape, stars, props, cake);
  layer.append(root);
  return {
    setMotion(enabled) {
      toggleClass(root, "bday-still", !enabled);
    },
    destroy() {
      root.remove();
    },
  };
}
