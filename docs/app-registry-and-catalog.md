## App Registry

### AppLauncher - `appLauncher.js`

Central dispatcher. `launch(appId, swf, extra)` is the main entry point. Routes to app instances, sandboxed iframes for
games, or the Steam overlay. Handles analytics, achievements, Steam stats, and the installed apps registry.

### gamesList - `games/gamesList.js`

Registry of games/apps. `appMap[appId]` contains `{ type, title, url, icon }`.

- Types: `"game"`, `"swf"`, `"remote"`

### gameDescriptions - `games/gameDescriptions.js`

Rich metadata per app: title, description, genre, year, developer (`descriptionMap`).

### steam - `games/steam.js`

Yuki Steam storefront: `SteamSettings` persistence, game launch handling, playtime tracking.

### appCreator - `apps/appCreator.js`

UI to create custom shortcuts to external URLs. Auto-detects favicons, supports per-app CORS proxy. Saves custom apps to
`FS_FOLDER` (`["Apps"]` in the user home) and restores them on startup.

### installedApps - `apps/installedApps.js`

App registry system for managing installed/uninstalled apps. Provides dynamic app metadata, disable/uninstall support,
and custom naming. Integrates with AppLauncher for app management.

### webApps - `apps/webApps.js`

Factory for scramjet web apps. `getWebAppClass(serviceKey)` builds a `ScramjetWebApp` class from manifest `targetUrl`
entries — no app class needed.

---

## Application Catalog

### File & Explorer

| App              | File                  | Key Methods                                                                                                                           |
| ---------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ExplorerApp      | `apps/explorer.js`    | `open(path)`, `openTrash()`, `createInstance()`, `getInstance()`, `openSaveDialog()`, `openDirectoryDialog()`, `pasteToCurrentPath()` |
| fileDisplay      | `fileDisplay.js`      | Renders images, video, PDF, code, text, markdown                                                                                      |
| archiveExtractor | `archiveExtractor.js` | ZIP/7z extraction, list archive contents                                                                                              |

### Productivity

| App            | File                     | Notes                                                 |
| -------------- | ------------------------ | ----------------------------------------------------- |
| NotepadApp     | `apps/notepad.js`        | Text editor, file save/load                           |
| MarkdownApp    | `apps/markdown.js`       | Split-pane editor with live preview                   |
| Yuki Code      | `apps/monaco.js`         | Monaco editor (VSCode engine) integration             |
| CalculatorApp  | `apps/calculator.js`     | Scientific calculator with memory                     |
| OfficeAppProxy | `office/officeLoader.js` | Office 365 viewer for .docx/.xlsx/.pptx               |
| Yuki Convert   | `apps/yukiConvert.js`    | Local file converter (image, audio, video, documents) |
| Data Editor    | `apps/dataEditor.js`     | IndexedDB storage inspector for debugging             |

### Media & Emulators

| App              | File                      | Notes                                                           |
| ---------------- | ------------------------- | --------------------------------------------------------------- |
| Camera           | `apps/camera.js`          | Webcam access, photo capture                                    |
| YouTube          | `apps/youtube.js`         | YouTube integration                                             |
| JsDos            | `apps/jsdos.js`           | DOS emulation                                                   |
| V86              | `apps/v86.js`             | x86-64 full system emulation                                    |
| Yuki Emulator    | `apps/emulator.js`        | Multi-console ROM emulator (NES, SNES, GB, GBA, N64, PSX, etc.) |
| Ruffle           | `apps/ruffle.js`          | Flash player for SWF content                                    |
| Rhythms          | `apps/rhythms.js`         | System-wide audio visualizer                                    |
| Wallpaper Engine | `apps/wallpaperEngine.js` | Static, video and animated wallpapers                           |
| Discord          | `apps/discord.js`         | Discord client                                                  |
| Torrent Client   | `apps/torrentClient.js`   | Torrent downloads                                               |
| Maps             | `apps/maps.js`            | Interactive map viewer                                          |

### System Utilities

| App                 | File                            | Notes                                                                       |
| ------------------- | ------------------------------- | --------------------------------------------------------------------------- |
| TerminalApp         | `apps/terminal.js`              | Shell interpreter (ls, cd, mkdir, rm, cp, mv, cat, pwd, python http.server) |
| TaskManagerApp      | `apps/taskManager.js`           | Window/process list, close apps                                             |
| SettingsApp         | `settings/settings.js`          | Theme, wallpaper, taskbar, sound, DND, GUI scale, brightness, transparency  |
| AchievementsApp     | `achievements.js`               | Tracks launches, playtime milestones                                        |
| AboutApp            | `apps/about.js`                 | System info, version, credits                                               |
| What's New          | `apps/news.js`                  | News aggregation with unread bubble                                         |
| WeatherApp          | `apps/weather.js`               | Current weather and forecast                                                |
| YukiOS Guide        | `apps/yukiOsGuide.js`           | Interactive guide and tutorial system                                       |
| Clipboard Manager   | `apps/clipboardApp.js`          | Clipboard history and management                                            |
| Setup Wizard        | `apps/setupApp.js`              | First-run profile setup                                                     |
| Intro Tour          | `apps/introTour.js`             | Replayable 60-second guided desktop tour                                    |
| Shortcuts           | `apps/shortcuts.js`             | Keyboard shortcut manager (KeybindManager UI)                               |
| Yuki AI Assistant   | `apps/aiAssistant.js`           | Local, in-browser AI assistant (launch apps, manage files)                  |
| Theme Hub           | `apps/themeHub.js`              | Community theme browser/installer                                           |
| Launchpad           | `apps/launchpad.js`             | macOS-style fullscreen app grid                                             |
| Emoji Selector      | `apps/emojiSelector.js`         | Emoji picker with categories                                                |
| Default Apps        | `apps/defaultApps.js`           | File association management                                                 |
| Installed Apps      | `apps/installedApps.js`         | App registry: rename, disable, uninstall, custom names                      |
| System Apps         | `apps/systemApps.js`            | Core system utilities hub                                                   |
| App Creator         | `apps/appCreator.js`            | Custom web shortcuts to external URLs                                       |
| Browser             | `apps/browser.js`               | CORS proxy browser with tabs, bookmarks, Tor mode                           |
| Tor Browser         | `apps/torBrowser.js`            | Anonymous browsing via Tor                                                  |
| Clock               | `apps/clock.js`                 | Clock app                                                                   |
| Screenshot          | `apps/screenshot.js`            | Full-screen / window screenshot capture                                     |
| Color Picker        | `apps/colorPicker.js`           | Screen color picker                                                         |
| Eruda               | `apps/eruda.js`                 | Mobile-style dev tools                                                      |
| Run                 | `apps/run.js`                   | Quick command launcher                                                      |
| BTop                | `apps/btop.js`                  | Live system monitor                                                         |
| CMatrix             | `apps/cmatrix.js`               | Matrix rain screensaver                                                     |
| Magnifier           | `apps/magnifier.js`             | Screen magnifier                                                            |
| Lavat               | `apps/lavat.js`                 | Audio-reactive visualizer                                                   |
| VM Manager          | `apps/virtualMachineManager.js` | Manage v86 virtual machines                                                 |
| Remote Host         | `apps/RemoteHostApp.js`         | Remote desktop hosting with room codes                                      |
| Display Performance | `apps/displayPerformanceApp.js` | Display/performance monitoring                                              |
| Steam               | `games/steam.js`                | Yuki Steam storefront and game launcher                                     |
| Roblox              | `apps/roblox.js`                | Roblox Studio / Roblox client                                               |
| Room 3D             | `apps/room3d.js`                | 3D room mode (system mode)                                                  |

### System Services

| Service                   | File                                    | Role                                                                                                                                                                       |
| ------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DesktopUI                 | `desktopui/desktopui.js`                | Desktop background and icons                                                                                                                                               |
| startMenu                 | `desktopui/startMenu.js`                | Start menu and app grid UI                                                                                                                                                 |
| SystemUtilities           | `system.js`                             | Wallpaper loading and theme management                                                                                                                                     |
| wallpaperList             | `wallpaperList.js`                      | Wallpaper store (static/video/animated + custom)                                                                                                                           |
| SettingsApp               | `settings/settings.js`                  | Preference storage and settings UI                                                                                                                                         |
| WindowManager             | `windowManager.js`                      | Window facade — composes modules in `windowManager/`                                                                                                                       |
| WM modules                | `windowManager/`                        | `TaskbarSystem`, `WorkspaceManager`, `SnapSystem`, `LayoutManager`, `InputHandler`, `WindowStateManager`, `AppRestorationService`, `TilingLayoutEngine`, `AnimationSystem` |
| FileSystemManager         | `fs.js`                                 | Virtual filesystem facade                                                                                                                                                  |
| FS modules                | `fs/`                                   | `IndexedDBFS`, `BlobStorage`, `TrashManager`, `MountManager`, `ElectronFSAdapter`, `MetadataManager`                                                                       |
| EventBus                  | `core/EventBus.js`                      | Event system + `BusEvents` constants                                                                                                                                       |
| notificationCenter        | `notificationCenter.js`                 | Notification system                                                                                                                                                        |
| trayManager               | `tray/tray.js`                          | System tray                                                                                                                                                                |
| networkTray               | `tray/networkTray.js`                   | Network status display in system tray                                                                                                                                      |
| mediaTray                 | `mediaTray.js`                          | Media controls in system tray                                                                                                                                              |
| audioMixer                | `audioMixer.js`                         | Global audio, per-app volume via `createAudioTrack(appId)`                                                                                                                 |
| analytics                 | `analytics.js`                          | Usage tracking (launches, playtime, features)                                                                                                                              |
| clippy                    | `ai/clippy.js`                          | Virtual assistant with contextual tips                                                                                                                                     |
| SessionManager            | `SessionManager.js`                     | Login, user sessions, session persistence                                                                                                                                  |
| CommandPalette            | `commandPalette.js`                     | Command palette overlay                                                                                                                                                    |
| modeManager               | `modeManager.js`                        | Session modes: `MODES.MAC`, `MODES.TILING`, `MODES.CHROME_OS`, `MODES.STEAMDECK`, `MODES["3D"]`                                                                            |
| modes/                    | `modes/`                                | `macos/`, `chromeos/`, `steamdeck/`, `tiling/` implementations                                                                                                             |
| PortManager               | `services/PortManager.js`               | Named port registry for inter-app messaging                                                                                                                                |
| ProcessManager            | `services/ProcessManager.js`            | Process tracking and termination                                                                                                                                           |
| BatteryPerformanceManager | `services/BatteryPerformanceManager.js` | Power/battery mode handling                                                                                                                                                |
| GitManager                | `services/GitManager.js`                | Git operations for the virtual filesystem                                                                                                                                  |
| PyodideManager            | `services/PyodideManager.js`            | Python runtime for the terminal                                                                                                                                            |
| WebContainerManager       | `services/WebContainerManager.js`       | Node.js-in-browser runtime                                                                                                                                                 |
| ScramjetBaseApp           | `core/ScramjetBaseApp.js`               | Base class for scramjet-proxied web apps                                                                                                                                   |
| ScramjetWebAppFactory     | `core/ScramjetWebAppFactory.js`         | Factory for `targetUrl` web apps from manifests                                                                                                                            |

---

