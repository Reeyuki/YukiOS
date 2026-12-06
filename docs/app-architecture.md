## App Architecture

### BaseApp Interface

All apps extend `BaseApp` (`src/core/BaseApp.js`). The base class provides:

| Method                                                        | Purpose                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------- |
| `open(opts?)`                                                 | Create the app window — **must override** (throws by default) |
| `onClose(winId)`                                              | Lifecycle hook when a window closes                           |
| `isSingletonOpen(winId)`                                      | Check if a window already exists and focus it                 |
| `notify(title, message, type?, duration?, icon?, appSource?)` | Send a notification scoped to this app                        |
| `registerTray(winId, icon, label, options)`                   | Register with system tray                                     |
| `unregisterTray(winId)`                                       | Remove from system tray                                       |
| `sendToTray(winId)`                                           | Hide window + taskbar to tray                                 |
| `restoreFromTray(winId)`                                      | Restore window from tray                                      |
| `getSnapshot(winId)`                                          | Return state for session persistence                          |
| `restoreSnapshot(winId, data)`                                | Restore state from session                                    |

**Constructor receives:** The `os` bridge object (or services container). Apps store references to `this.wm`
(WindowManager), `this.fs` (FileSystemManager), `this.bus` (EventBus), `this.notifications` (NotificationCenter) for
direct use without `os.*` bridge.

### App Lifecycle

1. **Definition** — App class created in `src/apps/`
2. **Registration** — Class added to `APP_CLASS_MAP` in `AppLoader.js` and metadata to `APP_MANIFESTS` in
   `src/registry/AppManifest.js`
3. **Instantiation** — `loadApps(services)` in `AppLoader.js` creates one singleton instance per app class and registers
   it via `os.app.register(key, instance)`
4. **Launch** — `AppLauncher.launch(appId)` retrieves the singleton and calls `instance.open(appExtra)`
5. **Open** — `open()` creates a window via `os.window.create()`, builds UI, binds events
6. **Close** — `onClose(winId)` is called; the window element fires a `remove` event for cleanup

### Singleton Pattern

**Apps are singletons:** one instance per class, created at startup. The same instance's `open()` is called each time
the user launches the app. Multi-window apps (like Notepad) generate unique window IDs per call. Single-window apps use
`isSingletonOpen()` or a Set to prevent duplicates.

### Actual App Patterns

Three common patterns in the codebase:

**Singleton (one window at a time):**

```javascript
async open(opts) {
  if (await this.isSingletonOpen("my-app-win")) return;
  const win = os.window.create("my-app-win", "My App", "400px", "300px", { icon: "fas fa-star" });
  win.innerHTML = this.buildUI();
  // ... bind events
}
```

**Multi-instance (many windows):**

```javascript
open(opts = {}) {
  const winId = `myapp-${Date.now()}`;
  const win = os.window.create(winId, "My App", "500px", "400px", { icon: "fas fa-star" });
  this.instances.set(winId, { /* per-window state */ });
  win.addEventListener("remove", () => this.instances.delete(winId));
}
```

**Web app (URL-based):** Add an entry to `APP_MANIFESTS` with `targetUrl`, `launchType: "instance"`, and `windowSize`.
No class needed — the system creates a `ScramjetBaseApp` wrapper automatically.

---


**App lifecycle:**

1. **Definition** - App class created in `src/apps/`
2. **Registration** - App added to `APP_CLASS_MAP` in `AppLoader.js` and metadata to `APP_MANIFESTS` in
   `src/registry/AppManifest.js`
3. **Instantiation** - `loadApps(os, preloaded)` in `AppLoader.js` creates one singleton instance per manifest entry and
   registers it via `os.app.register(key, instance)`
4. **Launch** - `AppLauncher.launch(appId)` dispatches
5. **Open** - `app.open()` creates window via `os.window.create()`
6. **Close** - `onClose(winId)` cleanup hook called; the window element fires a `remove` event
