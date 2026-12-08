# Settings pane contract

Drop a file into `src/settings/panes/*.js` (not this `.md`). It is auto-globbed,
sorted by `order` then `id`, and rendered/bound like a native pane — no edits to
`settingsNav.js`, `settingRenderer.js`, `settings.js` or `settingsBinders.js`.

```js
import { StorageKeys } from "../../framework.js";

export default {
  id: "my-pane",            // nav id + DOM id of the pane
  group: "System",          // existing group title, or a new one is created
  title: "My Pane",
  icon: "fas fa-cog",
  order: 5,
  storageKeys: { myKey: StorageKeys.myKey }, // documented only
  render(settings) {
    return `<div id="my-pane" class="settings-category-pane">
      <div class="settings-category-header">My Pane</div>
      <div class="settings-card">...</div>
    </div>`;
  },
  bind(rootEl, ctx) {
    // ctx = { settings, save, notificationCenter, showSaved, fs, wm }
    // return an optional cleanup() to remove listeners
  },
  // OR declarative settings (no render/bind needed):
  // settings: [
  //   { key: "myKey", type: "toggle", label: "Enable", default: false,
  //     apply: (v) => os.events.emit(BusEvents.SETTINGS_CHANGED, { key: "myKey", value: v }) },
  // ],
};
```

The registry exposes `PANE_DESCRIPTORS` and `findPane(id)`. Nav highlight,
search filtering and lazy render work identically to native panes.
