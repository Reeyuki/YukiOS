const DAY_MS = 86400000;

export const SEASON_START = { month: 10, day: 10 };
export const SEASON_END = { month: 11, day: 1 };

const toKey = (month, day) => month * 100 + day;

export function isHalloweenSeason(date = new Date()) {
  const today = toKey(date.getMonth() + 1, date.getDate());
  return (
    today >= toKey(SEASON_START.month, SEASON_START.day) &&
    today <= toKey(SEASON_END.month, SEASON_END.day)
  );
}

export function daysUntilHalloween(date = new Date()) {
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const thisYear = Date.UTC(date.getFullYear(), 9, 31);
  const target =
    today > thisYear ? Date.UTC(date.getFullYear() + 1, 9, 31) : thisYear;
  return Math.round((target - today) / DAY_MS);
}

export function halloweenGreeting(date = new Date()) {
  const days = daysUntilHalloween(date);
  if (days === 0) return "Happy Halloween from YukiOS";
  if (days === 1) return "1 night until Halloween";
  return `${days} nights until Halloween`;
}
