const SWEETS = ["pink", "mint", "sky-blue", "lemon", "lilac"];

const lollipopArt = (color) =>
  `<svg viewBox="0 0 80 180" aria-hidden="true"><path d="M37 74h6v106h-6z" fill="var(--bday-white)"/><path d="M41 74h2v106h-2z" fill="var(--bday-cream-shade)"/><circle cx="40" cy="40" r="38" fill="var(--bday-${color}-dark)"/><circle cx="40" cy="39" r="35" fill="var(--bday-${color})"/><path d="M40 39c0-7 11-7 11 2 0 12-22 13-23-2-1-18 32-20 34 2 1 24-42 27-44-2C16 10 61 5 71 32" fill="none" stroke="var(--bday-white)" stroke-width="6" stroke-linecap="round"/><path d="M12 30Q17 14 33 9" fill="none" stroke="var(--bday-white)" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M40 82l-17-9v18zM40 82l17-9v18z" fill="var(--bday-cherry)"/><circle cx="40" cy="82" r="4.5" fill="var(--bday-pink)"/></svg>`;

const caneArt = () =>
  `<svg viewBox="0 0 70 150" aria-hidden="true"><path d="M20 146V36a18 18 0 0 1 36 0v10" fill="none" stroke="var(--bday-ink)" stroke-opacity=".4" stroke-width="16" stroke-linecap="round"/><path d="M20 146V36a18 18 0 0 1 36 0v10" fill="none" stroke="var(--bday-white)" stroke-width="13" stroke-linecap="round"/><path d="M20 146V36a18 18 0 0 1 36 0v10" fill="none" stroke="var(--bday-cherry)" stroke-width="13" stroke-dasharray="9 11"/><path d="M16 142V36q0-14 12-20" fill="none" stroke="var(--bday-white)" stroke-width="2.5" opacity=".7"/></svg>`;

const presentArt = (color, ribbon) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 42h80v56H10z" fill="var(--bday-${color})"/><path d="M66 42h24v56H66z" fill="var(--bday-${color}-dark)" opacity=".6"/><path d="M5 28h90v17H5z" fill="var(--bday-${color})"/><path d="M5 41h90v5H5z" fill="var(--bday-${color}-dark)"/><path d="M42 28h16v70H42z" fill="var(--bday-${ribbon})"/><path d="M53 28h5v70h-5z" fill="var(--bday-${ribbon}-dark)"/><path d="M50 28C22 26 18 4 34 6 46 8 50 20 50 28 50 20 54 8 66 6 82 4 78 26 50 28z" fill="var(--bday-${ribbon})" stroke="var(--bday-${ribbon}-dark)" stroke-width="2.5"/><path d="M8 31h84" stroke="var(--bday-white)" stroke-width="2" opacity=".7"/></svg>`;

const gumdropArt = (color) =>
  `<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M4 46C4 18 16 4 30 4s26 14 26 42q-26 7-52 0z" fill="var(--bday-${color})"/><path d="M40 7c10 6 16 19 16 39q-9 2-18 3 8-20 2-42z" fill="var(--bday-${color}-dark)" opacity=".6"/><path d="M13 30q2-14 11-19" fill="none" stroke="var(--bday-white)" stroke-width="4" stroke-linecap="round" opacity=".8"/><g fill="var(--bday-white)"><circle cx="24" cy="26" r="1.3"/><circle cx="33" cy="19" r="1.3"/><circle cx="19" cy="39" r="1.3"/><circle cx="35" cy="36" r="1.3"/><circle cx="46" cy="30" r="1.3"/></g></svg>`;

const place = (kind, left, bottom, height, art) =>
  `<div class="bday-cake-prop bday-cake-${kind}" style="left:${left}%;bottom:${bottom}%;height:${height}%">${art}</div>`;

export function candyPropsArt() {
  const lollipops = [
    [6, 16, 58],
    [13, 12, 42],
    [35, 16, 50],
    [84, 18, 56],
    [91, 13, 40],
  ].map(([left, bottom, height], index) =>
    place("lollipop", left, bottom, height, lollipopArt(SWEETS[index])),
  );
  const canes = [
    [2, 8, 34],
    [18, 20, 30],
    [41, 12, 32],
    [54, 14, 30],
  ].map((spot) => place("cane", ...spot, caneArt()));
  const presents = [
    [21, 9, 25, "sky-blue", "lemon"],
    [26, 9, 21, "pink", "mint"],
    [30, 8, 24, "lilac", "pink"],
    [22.5, 32, 18, "mint", "lilac"],
    [27, 28, 17, "lemon", "sky-blue"],
    [24.5, 4, 14, "pink", "lemon"],
  ].map(([left, bottom, height, color, ribbon]) =>
    place("present", left, bottom, height, presentArt(color, ribbon)),
  );
  const gumdrops = [4, 11, 16, 38, 45, 50, 58, 88].map((left, index) =>
    place(
      "gumdrop",
      left,
      1 + (index % 3) * 2,
      9 + (index % 3) * 2,
      gumdropArt(SWEETS[(index * 2) % 5]),
    ),
  );
  return [...lollipops, ...canes, ...presents, ...gumdrops].join("");
}
