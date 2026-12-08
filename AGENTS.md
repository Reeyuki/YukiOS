# YukiOS - Agent Reference

You are working under webos-desktop directory. when src is mentioned it means webos-desktop/

## Hard Rules

- Never commit or push (git commit, git push, git add) unless explicitly asked
- Never run `npm/pnpm format` or `npm/pnpm bf` unless user explicitly asks for it
- Never add comments — anywhere. Not in JS, not in HTML, not in CSS. Not even section dividers like
  `/* ---- Nav ---- */`. The existing codebase may have them, but you must not add new ones. Zero exceptions.
  JSDoc-style doc comments are only allowed for complex functions with non-obvious signatures.
- Before finalizing any code changes, run `pnpm build:dev` in `webos-desktop/`. A change that breaks the build is
  incomplete.
- Exception for trivial value-only edits (a color, size, text, timing constant, gradient stop, SVG coordinate, single
  variable) that add, remove or rename no file and change no import, export or signature: skip the build, run
  `node --check` on the changed JavaScript instead, and state that the build was skipped.
- Build once per task, not once per step.
- Always use CSS variables from `src/styles/style.css`. Never hardcode colors.
- When making significant changes, new features, or new apps: add a news entry as a new file `src/news/<YYYY-MM-DD>-<slug>.json` (one entry object per file, newest sorts first) with a
  `date`, optional `label`, and `sections` array. Each section has an `icon`, `title`, and `items` (array of
  `[icon, title, description]` triples). Descriptions must be under 15 words, active-voice, and punchy. Bad: 'First-time
  setup now includes a dedicated profile step...' Good: 'Choose your nickname and avatar during setup, with a quick
  final preview!'. No punchlines or separating sentences with "—" or "-". Never use filler urgency words like
  "instantly", "immediately", "now", "right away", "in seconds", or similar in news descriptions. Describe what the
  feature does instead of how fast it feels.
- Never use the "—" symbol anywhere in code, copy, or UI text. Never split punchlines or descriptions across a "-" or "—" divider. Write complete, direct sentences instead. This applies to all AI-generated text, comments, news entries, feature descriptions, and user-facing strings.
- When adding a new app, add a `description` field to its manifest entry in `src/registry/AppManifest.js`
- Always use StorageKeys from `src/StorageKeys.js` for localStorage access. Never hardcode localStorage key strings.
- Always use `ServiceKeys` from `src/ServiceKeys.js` for `os.app` service lookups and cross-app dependencies. Never
  hardcode service-key strings like `"explorerApp"` or `"sessionManager"`.
- Always use `src/framework.js` barrel for app-level imports. When writing a new app, import
  `{ BaseApp, PersistenceTypes, os, StorageKeys, ServiceKeys, APP_MANIFESTS }` from `"../framework.js"` instead of
  separate modules. Import StorageKeys and use the defined constants. If a new key is needed, add it to StorageKeys.js
  first.
- Never use this.wm.\*, always use os.window module for window operations
- Always use `os.storage` API instead of bare `localStorage`; the storage module handles serialization/deserialization
  automatically.
- Never use browser native alerts, prompts, or confirms (alert(), prompt(), confirm()). Always use the OS-level dialog
  API (`os.dialog`) instead. Use `os.dialog.alert(title, message)`, `os.dialog.confirm(title, message)`, or
  `os.dialog.prompt(title, message, defaultValue?)`. For file selection, use `os.dialog.fileOpen()` or
  `os.dialog.fileSave()`.
- Never use `document.querySelector`, `document.querySelectorAll`, or direct DOM manipulation methods. Always use the
  utility functions from `src/shared/domUtils.js` instead. Import and use `$` (querySelector), `$$` (querySelectorAll),
  `bindEvent`, `toggleClass`, `setText`, `setHTML`, `createElement`, etc. For general utility functions, use
  `src/utils/utils.js` (e.g., `formatSize`, `isImageFile`, `isTextFile`, `pluralize`).
- Use os.notify.send() sparingly and only for meaningful, discrete, user-facing events that represent a genuine state change or completion the user needs to know about. Never add notifications for trivial, low-value, or high-frequency actions (e.g., drag repositioning, hover states, layout/positional updates, theme/wallpaper previews, or any continuously-updating process). When in doubt, omit the notification. Keep existing legitimate notifications intact and add notifications if its useful to add.
- If a change introduces a new system, abstraction, manager, API surface, or reusable capability, create a new file and
  integrate it via imports. Only modify existing files if the change is a direct refinement of existing logic without
  introducing a new responsibility boundary.
- Always use `KeybindManager` from `src/keybindManager.js` for keyboard shortcuts instead of raw `keydown` listeners
  with hardcoded key checks. Use `KeybindManager.matches(event, id)` to check key combinations and register new keybinds
  in `KEYBIND_DEFINITIONS` inside that file. Never define key combos inline in event handlers.
- If user asks you to create a new app, read DEVELOPMENT.md to learn how to create a new app.
- Never use grep, instead always use rg (ripgrep)
- Never use variable or function names (or any naming convention) starting with `_` (underscore). All identifiers must
  use descriptive names without leading underscores.
- When applying changes to multiple files (2+ files), you MUST launch multiple concurrent Task sub-agents in a SINGLE
  message (one `task` tool call per sub-agent). Each sub-agent handles a SPECIFIC, NON-OVERLAPPING set of files. Never
  batch all files into one sub-agent. Never edit multiple files sequentially in your own context. Each sub-agent prompt
  must enumerate exactly which files it should edit and what changes to make. Group files by ownership/subsystem to
  avoid two agents editing the same file. Example: for a 12-file change, launch 4 sub-agents of 3 files each, not 1
  sub-agent with all 12 files.
- This rule applies to SUBSTANTIAL changes only (new features, multi-step edits, or diffs that meaningfully add
  context). Trivial edits — adding a one-line method call, inserting a single guard, renaming a reference, touching 2-3
  files with a few lines each — may be done directly from your own context. Do not spawn sub-agents for edits that take
  under a few seconds of work.

---

## Code Quality Guidelines

Write modular, clean, and DRY code. Follow these principles:

- **Modularity**: Separate concerns into focused modules. Each file should have a single, clear responsibility. Avoid
  monolithic files that handle multiple unrelated concerns.
- **Single Responsibility**: Functions and classes should do one thing well. If a function does more than one thing,
  split it into smaller, focused functions.
- **DRY (Don't Repeat Yourself)**: Never duplicate logic. Use shared utilities from `src/shared/` instead of
  reimplementing common functionality. If you find yourself writing the same code in multiple places, extract it into a
  reusable function.
- **Prefer Existing Utilities**: Before writing new utility functions, check `src/shared/` for existing helpers. Common
  patterns like dialogs, asset resolution, and platform detection already have implementations.
- **Clean Function Names**: Use descriptive, action-oriented function names. `installApp()` is better than `doIt()`.
  `validateUrl()` is better than `check()`.
- **Avoid Deep Nesting**: More than 3 levels of nesting indicates a need for refactoring. Use early returns and guard
  clauses to reduce nesting.
- **Keep Functions Small**: Functions should fit on a screen (typically < 50 lines). If a function is longer, consider
  splitting it into smaller helper functions.
- **Use Meaningful Variables**: Variable names should reveal intent. `userList` is better than `data`. `isValid` is
  better than `flag`.
- **Avoid Magic Numbers/Strings**: Extract constants to the top of the file or a constants file. Use CSS variables for
  styling values.
- **Consistent Patterns**: Follow existing patterns in the codebase. If similar apps use a certain structure, follow
  that structure for new apps.
- **Enforce KISS and YAGNI:** Write the absolute minimum code required to make current tests pass; do not build abstract
  factories, extra interfaces, or future-proof scaffolding for features that are not explicitly requested in the prompt.

---

## Styling System

YukiOS uses a dark glassmorphism theme with a comprehensive theming system. All rules below are non-negotiable.

- **CSS Variables**: Use `--brand` (accent), `--text-primary`, `--text-secondary`, `--bg-primary`, `--bg-secondary`,
  `--glass`, `--glass-border`, `--error`. Never introduce new hues or hardcoded values.
- **Color Hue**: All colors use unified hue 265 (purple). Never mix in gray or blue hues.
- **Glassmorphism**: `backdrop-filter: blur(32px+)`, semi-transparent `rgba` backgrounds (0.6–0.98 opacity), subtle
  borders (`rgba(255,255,255,0.08–0.12)`).
- **Depth**: Multi-layer box shadows - `0 24px 64px rgba(0,0,0,0.65)` + inset highlight.
- **Typography**: System fonts or JetBrains Mono for code. 13–16px base (minimum 12px for any readable text). Opacity
  0.7–0.9 for secondary text. Never use font-size below 12px for user-facing content unless absolutely necessary (e.g.,
  badges, timestamps).
- **Radius**: 6–14px depending on element size.
- **Transitions**: 0.1–0.2s for hover states.
- **Light Theme**: Override via `html[data-theme="light"]` with solid colors (`#fff`, `#f0f0f0`, `#111`, `#666`).
- **Scrollbars**: 8px width, `rgba(255,255,255,0.12)` thumb.
- **Checkboxes/Inputs**: Never use native browser checkboxes, plain inputs, or dropdowns. Always use `appearance: none`,
  @src/shared/selectMenu.js, and @src/shared/rangeSlider.js component. `-webkit-appearance: none`, custom
  border/background, and `::after` pseudo-element for checkmarks via CSS variables.
- **Theming System**: Comprehensive theme engine with 25+ built-in themes, transparent UI toggle, advanced brightness
  controls, and GUI scale options. Themes are managed via `settings.js` and applied through CSS variables.
- Never introduce new inline styles.
- Prefer CSS classes.
- Existing inline styles may be migrated to css classes when touched.
- New declarative UI definitions should use class names instead of style objects.

## File Size Guidelines

Target maximums:

- Utility modules: <300 lines
- Runtime modules: <500 lines
- Apps: <1000 lines

When a file exceeds these sizes:

- Prefer extracting focused modules.
- Prefer composition over adding more methods.
- New features should be added to extracted modules when possible.

## Do not increase file size when a clean extraction is feasible.

## Architecture

```
main.js initializes services
    ↓
Services (WindowManager, FileSystemManager, NotificationCenter, EventBus, TrayManager, PortManager)
    ↓
60+ Applications (all inherit BaseApp, receive injected services)
    ↓
Desktop UI renders windows, taskbar, start menu
```

The codebase is modular — facades delegate to sub-directories:

- `windowManager.js` + `windowManager/` — window lifecycle, taskbar, workspaces, snapping, tiling layout
- `desktopui/` — desktop, start menu, widgets, icon manager, drag & drop
- `fs.js` + `fs/` — IndexedDB/Electron filesystem, blob storage, trash, mounts
- `core/` — `BaseApp`, `ScramjetBaseApp`, `ScramjetWebAppFactory`, `EventBus`, `WindowRecord`
- `os/` — the `os.*` bridge API surface (`OSBridge.js`, `window.js`, `fs.js`, `dialog.js`, `storage.js`, `modes.js`)
- `services/` — `PortManager`, `ProcessManager`, `BatteryPerformanceManager`, `GitManager`, `PyodideManager`,
  `WebContainerManager`
- `modes/` — `macos/`, `chromeos/`, `steamdeck/`, `tiling/` session modes
- `games/` — `gamesList`, `gameDescriptions`, `GameLauncher`, `GameRenderer`, `GameUI`, `steam`
- `terminal/` — shell parser/interpreter, ANSI renderer, python http.server
- `shared/` — DOM utils, dialogs, asset resolver, theme engine, file kind detection

## Reference Docs (read on demand)

- OS bridge (`os.window`, `os.fs`, `os.notify`, `os.app`, etc.): read `docs/os-bridge-api.md` before using an `os.*` API.
- Shared helpers in `src/shared/`: read `docs/shared-utilities.md` before writing a new utility.
- App registry (AppLauncher, gamesList, steam, appCreator, installedApps, webApps): read `docs/app-registry-and-catalog.md`.
- Application catalog and system services list: read `docs/app-registry-and-catalog.md`.
- File and directory dialogs (Explorer save/open/directory): read `docs/file-dialogs.md`.
- Adding an app or a URL-based web app: read `docs/adding-apps.md` first.
- BaseApp interface, app lifecycle, singleton patterns: read `docs/app-architecture.md`.
- Keyboard shortcuts and custom actions: read `docs/keybinds.md`.
