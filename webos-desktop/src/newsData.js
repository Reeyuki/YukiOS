// Aggregates news/*.json (one entry per file). Newest first: files sort by
// name DESCENDING. New entry => add news/<YYYY-MM-DD>-<slug>.json (date
// prefix sorts above the legacy 0001-0086 numbered files).
const modules = import.meta.glob("./news/*.json", {
  eager: true,
  import: "default",
});

const NEWS_ENTRIES = Object.entries(modules)
  .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
  .map(([, entry]) => entry);

function newsDayKey(date) {
  if (!date || typeof date !== "string") return "";
  const parsed = Date.parse(date);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }
  return date.trim().toLowerCase();
}

export function groupNewsByDay(updates) {
  const groups = [];
  for (const update of Array.isArray(updates) ? updates : []) {
    if (!update) continue;
    const key = newsDayKey(update.date);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.updates.push(update);
    } else {
      groups.push({ key, date: update.date || "", updates: [update] });
    }
  }
  return groups;
}

export default NEWS_ENTRIES;
