// Auto-registered settings panes. Each file in panes/*.js exports a default
// descriptor:
//   { id, group, title, icon, order, render(settings), bind(rootEl, ctx)?, storageKeys? }
// Descriptors are sorted by `order` then `id`. No edits to shared settings files
// are required to add a new pane: just drop a file into panes/.
const modules = import.meta.glob("./panes/*.js", { eager: true });

const descriptors = [];
for (const [path, mod] of Object.entries(modules)) {
  const def = mod && mod.default;
  if (def && def.id) descriptors.push(def);
}

descriptors.sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.id).localeCompare(String(b.id)));

export const PANE_DESCRIPTORS = descriptors;

export function findPane(id) {
  return descriptors.find((d) => d.id === id);
}

export default PANE_DESCRIPTORS;
