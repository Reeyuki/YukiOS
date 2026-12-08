# AI_MAP: plug-in seams (read this first, paste instead of big files)

Rule: new feature = NEW files in the folders below. Do not edit AppManifest.js, AppLoader.js,
settingRenderer.js, settingsBinders.js, settingsNav.js, StorageKeys.js, news.json, or terminal.js
unless a seam below does not cover the need. All paths under `webos-desktop/src/`.

## 1. New app (3 files)
- `apps/<name>.js` : class extends BaseApp (see core/BaseApp.js, docs/adding-apps.md).
- `registry/apps/<serviceKey>.js` : `export default { serviceKey, title, icon, type, category, launchType, windowIdPatterns, description, order }`
  (pure data, importable in Node; `order` default 100000 = end of list). `scripts/validateRegistry.js` checks it.
- `registry/classes/<serviceKey>.js` : `export { MyApp as default } from "../../apps/<name>.js";`
- `styles/<name>.css` imported by the app.

## 2. New settings pane or setting (1 file)
`settings/panes/<name>.js`, default export:
- custom: `{ id, group, title, icon, order, render(settings) -> html, bind(rootEl, ctx)?, storageKeys? }`
- declarative: `{ id, group, title, icon, order, settings: [{ key, type: "toggle"|"select"|"slider", label, desc, default, options?, min?, max?, step?, apply?(v) }] }`
Contract details: `settings/panes/_example.md`.

## 3. New terminal command (1 file)
`terminal/commands/<name>.js`: `export default { name | names:[], description, usage?, override?, run(args, ctx) }`
ctx: print, printError, printInline, env, fs, pathToAbs, resolvePath, getPath/setPath, hasCommand, executeCommand, signal, formatSize, rawMode, altScreen.
Docs: `terminal/commands/_README.md`.
Terminal lifecycle hooks (history file, rc file, prompt, panes): `terminal/plugins/<id>.js`
`export default { id, init(terminal), onCommand?(line, terminal), onExit?(terminal) }`. Docs: `terminal/plugins/_README.md`.

## 4. Storage keys (1 file)
`storageKeys/<feature>.js`: `export default { myKey: "yukiOS_my_key" }` auto-merged into `StorageKeys`.

## 5. News entry (1 file)
`news/<YYYY-MM-DD>-<slug>.json`: one entry `{ date, label, sections:[{icon,title,items:[[icon,title,text]]}] }`.
Sorted by filename DESCENDING (date-prefixed names sort above legacy `00NN-*`).

## Still hand-edited hot spots (no seam yet)
windowManager/TaskbarSystem.js, windowManager/AnimationSystem.js, games/steam.js, games/GameUI.js,
games/GameRenderer.js, notificationCenter.js. Paste only the relevant function, not the whole file.

## Verify
`cd webos-desktop && pnpm build` (prebuild runs validateRegistry + generateAppList).
