const pluginModules = import.meta.glob("./plugins/*.js", { eager: true });

function normalizePlugin(def) {
  const items = Array.isArray(def) ? def : [def];
  const out = [];
  for (const item of items) {
    if (!item || !item.id || typeof item.init !== "function") continue;
    out.push({
      id: item.id,
      init: item.init,
      onCommand: item.onCommand || null,
      onExit: item.onExit || null,
    });
  }
  return out;
}

export function loadTerminalPlugins() {
  const plugins = [];
  for (const [, mod] of Object.entries(pluginModules)) {
    const def = mod.default;
    if (!def) continue;
    plugins.push(...normalizePlugin(def));
  }
  return plugins;
}
