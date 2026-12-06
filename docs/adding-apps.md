## Adding a Web App (URL-based)

For simple web apps that just load a URL in scramjet, you can use the web app system instead of creating a full app
class. Web Apps use scramjet proxy underneath.

### Step 1: Add Entry to AppManifest.js

Add a manifest entry to `webos-desktop/src/registry/AppManifest.js` with `targetUrl` and `windowSize` fields:

```javascript
export const APP_MANIFESTS = [
  // ... existing entries
  {
    serviceKey: "myWebApp",
    enhanced: true,
    type: "system",
    title: "My Web App",
    icon: "fas fa-globe",
    launchType: "instance",
    windowIdPatterns: ["my-web-app"],
    category: "internet",
    persistContentState: false,
    clippy: { message: "Your app description here.", animation: ClippyAnimation.Show },
    description: "Brief description under 15 words for the app guide.",
    targetUrl: "https://example.com",
    windowSize: ["90vw", "85vh"]
  }
];
```

## Adding a New App

Follow these steps to create a new app. Apps extend `BaseApp` and build their UI imperatively in the `open()` method.

### 1. Create App File

Create `src/apps/myApp.js`:

```javascript
import "../styles/myApp.css";
import { BaseApp, os } from "../framework.js";

export class MyApp extends BaseApp {
  constructor(services) {
    super(services);
    this.openWindows = new Set();
  }

  open(opts = {}) {
    const winId = "my-app";
    if (this.openWindows.has(winId)) return;

    const win = os.window.create(winId, "My App", "500px", "400px", {
      icon: "fas fa-star"
    });

    win.innerHTML = `
      <div class="my-app-root">
        <p>Hello from My App!</p>
      </div>
    `;

    this.openWindows.add(winId);
    this.win = win;

    win.addEventListener("remove", () => {
      this.openWindows.delete(winId);
    });
  }

  onClose(winId) {
    this.openWindows.delete(winId);
  }
}
```

**Key patterns:**

- `open()` creates the window via `os.window.create()` — returns the window div
- Use `addEventListener()` for events, not declarative syntax
- Track open windows with `this.openWindows` (a Set) to prevent duplicates or manage instances
- The `remove` event on the window element is the cleanup hook for per-window state
- `onClose(winId)` is called by the system when a window closes

### 2. Add CSS Styling

Create `src/styles/myApp.css` with YukiOS styling:

```css
.my-app-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-secondary);
  padding: 16px;
  gap: 16px;
}
```

**Important:** Import the CSS at the top of your app file (as shown in step 1). Do not add `<link>` tags to
`index.html`.

### 3. Add Entry to AppManifest.js

Add manifest entry to `src/registry/AppManifest.js`:

```javascript
export const APP_MANIFESTS = [
  // ... existing entries
  {
    serviceKey: "myApp",
    type: "system",
    title: "My App",
    icon: "fas fa-star",
    launchType: "instance",
    windowIdPatterns: ["my-app"],
    category: "office",
    description: "Brief description under 15 words for the app guide."
  }
];
```

**Manifest fields:**

- `serviceKey` — Maps to the key in `APP_CLASS_MAP` in AppLoader.js (omitted for `source`-based entries)
- `enhanced` — Flag for enhanced app features
- `type` — Always `"system"` for native apps
- `title` — Display name
- `icon` — Font Awesome class (e.g. `"fas fa-star"`) or CDN URL
- `launchType` — `"instance"`, `"steam"`, `"iframe"`, `"remote"`, or `"method"`
- `windowIdPatterns` — Identifies window IDs for session restoration
- `category` — `"system"`, `"office"`, `"internet"`, `"games"`, `"graphics"`, `"development"`, `"media"`, `"help"`,
  `"utilities"`
- `clippy` (optional) — `{ message, animation }` for Clippy assistant
- `description` (optional) — App description for the guide
- `fileAssociations` (optional) — `{ extensions: [...] }` for default-app handling
- `launchMethod` (optional) — Custom method name for `launchType: "method"`
- `targetUrl` (optional) — URL for scramjet web apps, combined with `windowSize: ["90vw", "85vh"]`
- `source` (optional) — URL for `iframe`/`remote` launch types
- `trayOptions` (optional) — `{ contextMenuItems, onClick, onQuit }`
- `isHeavy` (optional) — Mark as resource-intensive
- `excludeFromInstalledApps` (optional) — Hide from Installed Apps list
- `persistContentState` (optional) — Enable session content persistence
- `onLoad` (optional) — Callback when the app instance loads

### 4. Add to AppLoader.js

Add import and entry to `APP_CLASS_MAP` in `src/AppLoader.js`:

```javascript
import { MyApp } from "./apps/myApp.js";

const APP_CLASS_MAP = {
  // ... existing entries
  myApp: MyApp
};
```

### 5. Verify Build

Run build to verify:

```bash
cd webos-desktop && pnpm build:dev
```

---

