const DAY_MS = 86400000;
const MAX_TIMER_MS = 3600000;

const isNewYearDay = (date) => date.getMonth() === 0 && date.getDate() <= 2;

export function isNewYearSeason(date = new Date()) {
  return isNewYearDay(date) || (date.getMonth() === 11 && date.getDate() >= 30);
}

export function getCelebratedYear(date = new Date()) {
  return isNewYearDay(date) ? date.getFullYear() : date.getFullYear() + 1;
}

export function msUntilNewYear(date = new Date()) {
  const target = new Date(getCelebratedYear(date), 0, 1);
  return Math.max(0, target - date);
}

export function newYearGreeting(date = new Date()) {
  const year = getCelebratedYear(date);
  if (isNewYearDay(date)) return `Happy New Year ${year}`;
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((Date.UTC(year, 0, 1) - today) / DAY_MS);
  return days === 1
    ? `Tonight we welcome ${year}`
    : `${days} days until ${year}`;
}

export function watchMidnight(onMidnight) {
  let timer = 0;
  const wait = () => {
    const remaining = msUntilNewYear();
    if (remaining === 0) return;
    timer = setTimeout(
      () => {
        if (msUntilNewYear() === 0) onMidnight();
        else wait();
      },
      Math.min(remaining, MAX_TIMER_MS),
    );
  };
  wait();
  return () => clearTimeout(timer);
}
