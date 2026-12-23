const DAY_MS = 86400000;
const BIRTH_YEAR = 2025;
const BIRTH_MONTH = 11;
const FIRST_DAY = 19;
const LAST_DAY = 21;

export function isBirthdaySeason(date = new Date()) {
  const day = date.getDate();
  return (
    date.getFullYear() > BIRTH_YEAR &&
    date.getMonth() === BIRTH_MONTH &&
    day >= FIRST_DAY &&
    day <= LAST_DAY
  );
}

function getCelebratedBirthdayYear(date) {
  const isPast = date.getMonth() === BIRTH_MONTH && date.getDate() > LAST_DAY;
  return date.getFullYear() + (isPast ? 1 : 0);
}

export function getBirthdayAge(date = new Date()) {
  return Math.max(1, getCelebratedBirthdayYear(date) - BIRTH_YEAR);
}

export function birthdayGreeting(date = new Date()) {
  const age = getBirthdayAge(date);
  if (isBirthdaySeason(date)) return `YukiOS turns ${age}`;
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const target = Date.UTC(BIRTH_YEAR + age, BIRTH_MONTH, FIRST_DAY);
  const days = Math.round((target - today) / DAY_MS);
  return `${days} ${days === 1 ? "day" : "days"} until YukiOS turns ${age}`;
}
