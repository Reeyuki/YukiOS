const pluginModules = import.meta.glob("./commands/*.js", { eager: true });

function normalizePlugin(def) {
  const items = Array.isArray(def) ? def : [def];
  const out = [];
  for (const item of items) {
    if (!item || !item.run || typeof item.run !== "function") continue;
    const names = item.names
      ? Array.isArray(item.names)
        ? item.names
        : [item.names]
      : item.name
      ? [item.name]
      : [];
    if (!names.length) continue;
    out.push({
      names,
      description: item.description || "",
      usage: item.usage || "",
      override: !!item.override,
      run: item.run,
    });
  }
  return out;
}

export function loadCommandPlugins() {
  const plugins = [];
  for (const [, mod] of Object.entries(pluginModules)) {
    const def = mod.default;
    if (!def) continue;
    plugins.push(...normalizePlugin(def));
  }
  return plugins;
}
