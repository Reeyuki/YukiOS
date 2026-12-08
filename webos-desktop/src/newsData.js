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

export default NEWS_ENTRIES;
