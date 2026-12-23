const treeBaubles = [
  [140, 88, 5],
  [123, 105, 4.5],
  [158, 108, 5],
  [140, 125, 6],
  [111, 135, 4],
  [171, 137, 5],
  [128, 151, 5],
  [151, 157, 4.5],
  [98, 171, 5],
  [180, 174, 5],
  [137, 182, 5],
  [160, 194, 6],
  [115, 198, 4.5],
  [85, 207, 5],
  [194, 213, 4],
  [142, 218, 5],
  [121, 230, 4],
  [169, 234, 5],
  [102, 242, 5],
  [185, 248, 4.5],
  [139, 253, 6],
  [76, 263, 5],
  [116, 272, 4.5],
  [164, 276, 5],
  [202, 283, 4],
  [137, 292, 5],
];
const lightPositions = [
  [140, 94],
  [126, 112],
  [154, 116],
  [108, 128],
  [173, 131],
  [139, 145],
  [93, 157],
  [121, 166],
  [161, 169],
  [189, 158],
  [109, 187],
  [143, 190],
  [176, 197],
  [81, 207],
  [125, 211],
  [158, 220],
  [197, 215],
  [101, 231],
  [140, 238],
  [180, 235],
  [67, 250],
  [117, 255],
  [159, 261],
  [208, 251],
  [94, 277],
  [137, 281],
  [178, 274],
  [226, 268],
  [112, 298],
  [153, 302],
  [190, 294],
  [135, 316],
];
const treeTier = (top, bottom, half, id) => {
  const steps = 7;
  const points = [];
  for (let index = 0; index <= steps; index += 1) {
    const x = 140 - half + (half * 2 * index) / steps;
    const y =
      bottom - (index === 0 || index === steps ? 0 : index % 2 ? 11 : 2);
    points.push(`${x},${y}`);
  }
  const side = half * 0.48;
  const path = `M 140 ${top} C ${140 - side * 0.36} ${top + 10}, ${140 - half * 0.72} ${bottom - 29}, ${140 - half} ${bottom - 9} Q ${140 - half * 0.94} ${bottom + 9}, ${140 - half * 0.75} ${bottom - 4} Q ${140 - half * 0.56} ${bottom + 12}, ${140 - half * 0.42} ${bottom - 5} Q ${140 - half * 0.24} ${bottom + 14}, 140 ${bottom - 3} Q ${140 + half * 0.25} ${bottom + 13}, ${140 + half * 0.42} ${bottom - 5} Q ${140 + half * 0.62} ${bottom + 12}, ${140 + half * 0.76} ${bottom - 4} Q ${140 + half * 0.95} ${bottom + 8}, ${140 + half} ${bottom - 9} C ${140 + half * 0.7} ${bottom - 43}, ${140 + half * 0.4} ${top + 12}, 140 ${top} Z`;
  return `<g class="xmas-tier xmas-tier-${id}"><path d="${path}" fill="var(--xmas-pine-dark)" transform="translate(0 6)"/><path d="${path}" fill="var(--xmas-pine)"/><path d="M 140 ${top + 5} C ${140 - side * 0.5} ${top + 20}, ${140 - half * 0.64} ${bottom - 33}, ${140 - half * 0.84} ${bottom - 16} Q ${140 - half * 0.78} ${bottom - 1}, ${140 - half * 0.65} ${bottom - 15} Q ${140 - half * 0.48} ${bottom + 1}, ${140 - half * 0.36} ${bottom - 16} Q ${140 - half * 0.19} ${bottom + 3}, 140 ${bottom - 14} L 140 ${top + 5} Z" fill="var(--xmas-pine-light)"/><path d="M ${140 - half + 6} ${bottom - 15} Q ${140 - half * 0.87} ${bottom - 1}, ${140 - half * 0.74} ${bottom - 12} Q ${140 - half * 0.57} ${bottom + 2}, ${140 - half * 0.42} ${bottom - 13} Q ${140 - half * 0.2} ${bottom + 3}, 140 ${bottom - 12} Q ${140 + half * 0.25} ${bottom + 1}, ${140 + half * 0.42} ${bottom - 13} Q ${140 + half * 0.62} ${bottom + 1}, ${140 + half * 0.76} ${bottom - 12} Q ${140 + half * 0.9} ${bottom}, ${140 + half - 5} ${bottom - 16}" fill="none" stroke="var(--xmas-snow)" stroke-width="8" stroke-linecap="round"/><path d="M ${140 - half * 0.54} ${bottom - 49} Q 140 ${bottom - 31}, ${140 + half * 0.54} ${bottom - 49}" fill="none" stroke="var(--xmas-gold)" stroke-width="3"/><path d="M ${140 - half * 0.73} ${bottom - 31} Q 140 ${bottom - 12}, ${140 + half * 0.73} ${bottom - 31}" fill="none" stroke="var(--xmas-amber)" stroke-width="3"/><path d="M ${140 - half * 0.88} ${bottom - 16} Q 140 ${bottom + 3}, ${140 + half * 0.88} ${bottom - 16}" fill="none" stroke="var(--xmas-gold)" stroke-width="3"/></g>`;
};
export function treeArt() {
  const tiers = [
    [70, 123, 25],
    [102, 168, 47],
    [142, 211, 70],
    [181, 254, 91],
    [218, 291, 107],
    [250, 310, 115],
  ];
  const tierMarkup = tiers
    .map((tier, index) => treeTier(...tier, index))
    .join("");
  const baubles = treeBaubles
    .map(
      ([x, y, r], index) =>
        `<g class="xmas-bauble"><circle cx="${x}" cy="${y}" r="${r}" fill="var(--xmas-${["red", "gold", "blue", "violet"][index % 4]})"/><path d="M ${x - 2} ${y - r - 2} h 4 v 4 h -4 z" fill="var(--xmas-gold)"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="1.4" fill="var(--xmas-snow)"/></g>`,
    )
    .join("");
  const lights = lightPositions
    .map(
      ([x, y], index) =>
        `<g class="xmas-tree-light xmas-tree-light-${index % 4}"><circle cx="${x}" cy="${y}" r="7" fill="var(--xmas-window-glow)" opacity=".32"/><circle cx="${x}" cy="${y}" r="2.5" fill="var(--xmas-amber)"/></g>`,
    )
    .join("");
  const gifts = `<g class="xmas-gifts"><path d="M25 327 Q40 320 58 327 L58 350 H25Z" fill="var(--xmas-red-dark)"/><path d="M25 327 Q39 324 42 327 V350 H25Z" fill="var(--xmas-red)"/><path d="M40 327 V350 M22 324 H61 V330 H22Z" stroke="var(--xmas-gold)" stroke-width="4" fill="var(--xmas-red)"/><path d="M39 324 Q28 312 35 312 Q42 312 41 324 Q42 312 49 313 Q54 317 42 325" fill="var(--xmas-gold)"/><path d="M63 331 Q77 324 92 331 L92 354 H63Z" fill="var(--xmas-green)"/><path d="M63 331 Q74 326 77 331 V354 H63Z" fill="var(--xmas-pine-light)"/><path d="M77 330 V354 M60 328 H95 V334 H60Z" stroke="var(--xmas-snow)" stroke-width="4" fill="var(--xmas-green)"/><path d="M76 327 Q66 316 73 316 Q80 317 78 328 Q81 317 88 319 Q92 323 79 329" fill="var(--xmas-red)"/><path d="M188 330 Q208 321 230 330 L230 353 H188Z" fill="var(--xmas-blue)"/><path d="M188 330 Q201 324 206 330 V353 H188Z" fill="var(--xmas-ice)"/><path d="M207 329 V353 M185 327 H234 V334 H185Z" stroke="var(--xmas-gold)" stroke-width="4" fill="var(--xmas-blue)"/><path d="M205 326 Q196 316 203 315 Q211 315 209 327 Q212 316 219 318 Q223 322 210 329" fill="var(--xmas-gold)"/><path d="M234 337 Q246 331 257 337 L257 353 H234Z" fill="var(--xmas-violet)"/><path d="M234 337 Q242 334 246 337 V353 H234Z" fill="var(--xmas-red)"/><path d="M246 336 V353 M231 334 H260 V340 H231Z" stroke="var(--xmas-snow)" stroke-width="3" fill="var(--xmas-violet)"/></g>`;
  return `<svg viewBox="0 0 280 360" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><radialGradient id="xmas-tree-star" cx="50%" cy="50%"><stop stop-color="var(--xmas-amber)" stop-opacity=".8"/><stop offset="1" stop-color="var(--xmas-amber)" stop-opacity="0"/></radialGradient></defs><circle class="xmas-star-halo" cx="140" cy="38" r="48" fill="url(#xmas-tree-star)"/><path d="M140 16 L146 31 L162 28 L151 40 L160 53 L144 49 L136 64 L133 48 L117 50 L128 38 L119 25 L135 30Z" fill="var(--xmas-gold)"/><path d="M140 20 L145 33 L157 31 L149 41 L155 50 L144 46 L137 58 L135 45 L123 47 L131 38 L124 29 L136 33Z" fill="var(--xmas-amber)"/><path d="M128 335 Q140 325 152 335 L152 351 H128Z" fill="var(--xmas-wood-dark)"/><path d="M131 335 Q138 330 141 335 V351 H131Z" fill="var(--xmas-wood)"/>${tierMarkup}${lights}${baubles}${gifts}<path d="M17 353 Q56 342 94 351 Q139 341 184 351 Q222 342 263 352 Q245 360 210 358 H58 Q32 360 17 353Z" fill="var(--xmas-snow)"/><path d="M18 354 Q68 349 97 356 Q142 347 183 356 Q224 348 261 354" fill="none" stroke="var(--xmas-snow-shade)" stroke-width="3"/></svg>`;
}
export function snowmanArt() {
  return `<svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><radialGradient id="xmas-snowman-ball"><stop stop-color="var(--xmas-snow)"/><stop offset=".76" stop-color="var(--xmas-snow)"/><stop offset="1" stop-color="var(--xmas-snow-shade)"/></radialGradient></defs><ellipse cx="60" cy="119" rx="35" ry="26" fill="url(#xmas-snowman-ball)"/><ellipse cx="60" cy="79" rx="27" ry="23" fill="url(#xmas-snowman-ball)"/><circle cx="60" cy="44" r="19" fill="url(#xmas-snowman-ball)"/><path d="M42 27 H77 L73 9 H48Z" fill="var(--xmas-ink)"/><path d="M47 12 H71 L74 27 H44Z" fill="var(--xmas-ink)"/><path d="M44 21 H75 V26 H44Z" fill="var(--xmas-red)"/><path d="M45 9 Q59 4 75 10 L73 14 Q60 10 47 14Z" fill="var(--xmas-snow)"/><path d="M40 68 Q59 76 80 67 L79 77 Q70 83 78 109 L66 111 L66 88 L54 87 L51 112 L40 110 Q47 84 40 78Z" fill="var(--xmas-red)"/><path d="M68 81 L79 78 L82 104 L89 107 L84 112 L75 109Z" fill="var(--xmas-red-dark)"/><path d="M75 109 L84 112 M77 106 L86 109 M78 103 L87 106" stroke="var(--xmas-gold)" stroke-width="2"/><path d="M36 81 Q23 72 17 61 M17 61 L12 54 M17 61 L10 62 M17 61 L19 53 M84 79 Q98 70 103 59 M103 59 L110 53 M103 59 L112 61 M103 59 L101 51" fill="none" stroke="var(--xmas-wood-dark)" stroke-width="3" stroke-linecap="round"/><circle cx="53" cy="42" r="2" fill="var(--xmas-ink)"/><circle cx="67" cy="42" r="2" fill="var(--xmas-ink)"/><path d="M59 46 L76 51 L59 54Z" fill="var(--xmas-amber)"/><circle cx="53" cy="55" r="1.4" fill="var(--xmas-ink)"/><circle cx="57" cy="58" r="1.4" fill="var(--xmas-ink)"/><circle cx="62" cy="59" r="1.4" fill="var(--xmas-ink)"/><circle cx="67" cy="58" r="1.4" fill="var(--xmas-ink)"/><circle cx="70" cy="55" r="1.4" fill="var(--xmas-ink)"/><circle cx="60" cy="81" r="2.5" fill="var(--xmas-ink)"/><circle cx="60" cy="94" r="2.5" fill="var(--xmas-ink)"/><circle cx="60" cy="106" r="2.5" fill="var(--xmas-ink)"/><path d="M28 139 Q57 131 92 139" fill="none" stroke="var(--xmas-snow-shade)" stroke-width="3"/></svg>`;
}
export function lampArt() {
  return `<svg viewBox="0 0 120 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><radialGradient id="xmas-lamp-glass"><stop stop-color="var(--xmas-window-glow)"/><stop offset="1" stop-color="var(--xmas-amber)" stop-opacity=".1"/></radialGradient></defs><circle class="xmas-lamp-glow" cx="60" cy="77" r="55" fill="url(#xmas-lamp-glass)"/><path d="M52 82 H68 L74 199 H46Z" fill="var(--xmas-wood-dark)"/><path d="M53 85 H59 V198 H50Z" fill="var(--xmas-gold)"/><path d="M42 198 H78 L85 207 H35Z" fill="var(--xmas-ink)"/><path d="M38 205 H82 V214 H38Z" fill="var(--xmas-wood)"/><path d="M34 214 H86 V219 H34Z" fill="var(--xmas-gold)"/><path d="M48 91 H72 M47 98 H73 M45 190 H75" stroke="var(--xmas-amber)" stroke-width="2"/><path d="M57 79 C37 72 34 61 43 54 C49 50 54 56 56 62 C53 46 63 39 70 45 C77 51 70 60 65 63 C82 54 91 60 86 68 C82 74 72 73 65 70" fill="none" stroke="var(--xmas-wood-dark)" stroke-width="4" stroke-linecap="round"/><path d="M39 72 H81 L76 120 H44Z" fill="var(--xmas-ink)"/><path d="M45 79 H75 L71 113 H49Z" fill="url(#xmas-lamp-glass)"/><path d="M45 79 L49 113 M75 79 L71 113 M43 77 H77 M44 115 H76" stroke="var(--xmas-gold)" stroke-width="3"/><path d="M35 72 H85 L80 79 H40Z" fill="var(--xmas-wood-dark)"/><path d="M40 120 H80 L85 127 H35Z" fill="var(--xmas-wood-dark)"/><path d="M36 69 Q60 61 84 69 L80 75 H40Z" fill="var(--xmas-snow)"/><path d="M41 68 Q60 63 79 68" fill="none" stroke="var(--xmas-snow-shade)" stroke-width="3"/><path d="M57 107 Q60 91 63 107 Q61 112 57 107Z" fill="var(--xmas-amber)"/><path d="M43 141 Q31 131 28 119 M43 141 Q28 139 23 132 M44 141 Q35 149 30 155 M44 141 Q48 129 52 119 M44 141 Q53 143 59 137" fill="none" stroke="var(--xmas-pine)" stroke-width="3" stroke-linecap="round"/><path d="M36 140 Q45 132 52 141 Q45 150 36 140Z" fill="var(--xmas-red)"/><path d="M42 140 Q36 133 40 132 Q46 133 44 139 Q48 134 51 137 Q51 141 44 142" fill="var(--xmas-gold)"/><path d="M20 219 Q58 213 98 219" fill="none" stroke="var(--xmas-snow)" stroke-width="4"/></svg>`;
}
