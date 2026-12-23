export const SEASON_START = { month: 12, day: 1 };
export const SEASON_END = { month: 1, day: 6 };

export function isChristmasSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return (
    (month === SEASON_START.month && day >= SEASON_START.day) ||
    (month === SEASON_END.month && day <= SEASON_END.day)
  );
}

export function daysUntilChristmas(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const targetYear = month === 11 && day > 25 ? year + 1 : year;
  return Math.round(
    (Date.UTC(targetYear, 11, 25) - Date.UTC(year, month, day)) / 86400000,
  );
}

export function christmasGreeting(date = new Date()) {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === 12 && day === 25) return "Merry Christmas from YukiOS";
  if (month === 12 && day >= 26) return "Happy holidays from YukiOS";
  if (month === 1 && day <= 6) return "Happy New Year from YukiOS";
  const sleeps = daysUntilChristmas(date);
  return `${sleeps} ${sleeps === 1 ? "sleep" : "sleeps"} until Christmas`;
}
