const hill = (name, color, rim) =>
  `<svg viewBox="0 0 1600 300" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${name}-fill" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".72"/><stop offset="1" stop-color="var(--xmas-snow)"/></linearGradient></defs><path d="M0 188 Q120 130 250 165 T510 148 T790 173 T1080 142 T1360 165 T1600 128 V300 H0Z" fill="url(#${name}-fill)"/><path d="M0 188 Q120 130 250 165 T510 148 T790 173 T1080 142 T1360 165 T1600 128" fill="none" stroke="${rim}" stroke-opacity=".44" stroke-width="2"/></svg>`;
export const hillFarArt = () =>
  hill("xmas-far", "var(--xmas-blue)", "var(--xmas-ice)");
export const hillMidArt = () =>
  hill("xmas-mid", "var(--xmas-snow-shade)", "var(--xmas-snow)");
export const hillNearArt = () =>
  `<svg viewBox="0 0 1600 300" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="xmas-near-fill" x2="0" y2="1"><stop stop-color="var(--xmas-snow)"/><stop offset=".58" stop-color="var(--xmas-snow-shade)"/><stop offset="1" stop-color="var(--xmas-ice)"/></linearGradient></defs><path d="M0 85 Q180 20 360 78 T730 58 T1100 84 T1390 42 T1600 75 V300 H0Z" fill="url(#xmas-near-fill)"/><path d="M0 85 Q180 20 360 78 T730 58 T1100 84 T1390 42 T1600 75" fill="none" stroke="var(--xmas-snow)" stroke-opacity=".72" stroke-width="3"/><path d="M90 135 Q240 110 390 140 T700 125 M920 155 Q1090 125 1260 150 T1510 130" fill="none" stroke="var(--xmas-ice)" stroke-opacity=".55" stroke-width="2"/></svg>`;
export function pineArt(variant = 0) {
  const forms = [
    [
      [60, 12, 18],
      [60, 36, 30],
      [60, 62, 42],
      [60, 91, 52],
      [60, 122, 60],
      [60, 154, 67],
    ],
    [
      [60, 10, 22],
      [60, 34, 34],
      [60, 61, 46],
      [60, 91, 56],
      [60, 123, 66],
      [60, 157, 72],
    ],
    [
      [60, 18, 17],
      [60, 42, 29],
      [60, 68, 38],
      [60, 98, 48],
      [60, 129, 57],
      [60, 160, 63],
    ],
  ];
  const tiers = forms[((variant % 3) + 3) % 3]
    .map(
      ([x, y, w], index) =>
        `<path d="M${x} ${y} Q${x - w * 0.34} ${y + 8} ${x - w * 0.47} ${y + 17} Q${x - w * 0.36} ${y + 20} ${x - w * 0.52} ${y + 25} Q${x} ${y + 31} ${x + w * 0.52} ${y + 25} Q${x + w * 0.36} ${y + 20} ${x + w * 0.47} ${y + 17} Q${x + w * 0.34} ${y + 8} ${x} ${y}Z" fill="url(#xmas-pine-${variant}-g${index})" stroke="var(--xmas-pine-dark)" stroke-opacity=".38" stroke-width="1.4"/><path d="M${x} ${y + 3} Q${x - w * 0.3} ${y + 12} ${x - w * 0.42} ${y + 17} Q${x - w * 0.23} ${y + 21} ${x - 3} ${y + 21}" fill="none" stroke="var(--xmas-snow)" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/><ellipse cx="${x - w * 0.28}" cy="${y + 21}" rx="${Math.max(4, w * 0.16)}" ry="3.4" fill="var(--xmas-snow)"/>`,
    )
    .join("");
  return `<svg viewBox="0 0 120 200" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg"><defs>${forms[((variant % 3) + 3) % 3].map((tier, index) => `<linearGradient id="xmas-pine-${variant}-g${index}" x1="0" x2="1" y1="0" y2="1"><stop stop-color="var(--xmas-pine-light)"/><stop offset=".58" stop-color="var(--xmas-pine)"/><stop offset="1" stop-color="var(--xmas-pine-dark)"/></linearGradient>`).join("")}</defs><path d="M54 164h12v36H54z" fill="var(--xmas-wood-dark)"/>${tiers}</svg>`;
}
