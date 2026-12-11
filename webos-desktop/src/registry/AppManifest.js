// Self-registering app manifest registry.
//
// Each file in ./apps/*.js exports one default manifest object with an `order`
// field. Adding an app means adding a file here (and a matching
// ./classes/<serviceKey>.js re-export if it has a JS class): no edits to this
// shared file or to AppLoader.js are required.

const appModules = import.meta.glob("./apps/*.js", { eager: true });

export const APP_MANIFESTS = [
  ...Object.values(appModules)
    .map((module) => module && module.default)
    .filter(Boolean),
]
  .sort(
    (a, b) =>
      (a.order ?? 0) - (b.order ?? 0) ||
      String(a.serviceKey ?? a.title ?? "").localeCompare(
        String(b.serviceKey ?? b.title ?? ""),
      ),
  );
