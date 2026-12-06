## OS Bridge API

The OS Bridge provides a unified API surface for applications to interact with system services. Instead of directly
accessing kernel services (WindowManager, FileSystemManager, NotificationCenter, EventBus, TrayManager, AppLauncher),
apps should use the `os.*` bridge.

**Import (preferred):**

```javascript
import { os } from "../framework.js";
```

### Window API - `os.window`

| Method                                                                   | Purpose                                                |
| ------------------------------------------------------------------------ | ------------------------------------------------------ |
| `create(id, title, width, height, options)`                              | Create styled window (auto-mounts, adds to taskbar)    |
| `close(win)`                                                             | Close window (accepts element or id string)            |
| `closeAll()`                                                             | Close all open windows                                 |
| `focus(win)` / `bringToFront(win)`                                       | Raise z-index, focus window                            |
| `minimize(win)`                                                          | Hide window, mark taskbar minimized                    |
| `maximize(win)` / `toggleFullscreen(win)`                                | Expand/restore window (fullscreen)                     |
| `setTitle(winId, title)` / `getTitle(winId)`                             | Set / read window title                                |
| `addToTaskbar(winId, title, icon, color)`                                | Add window to taskbar                                  |
| `removeFromTaskbar(winId)`                                               | Remove window from taskbar                             |
| `pinAppToTaskbar(appId, title, icon, color)`                             | Pin an app to the taskbar                              |
| `getWindowControls(externalUrl, showDownload)`                           | Get window control buttons HTML                        |
| `applySnap(win, direction)` / `unsnap(win)`                              | Snap / unsnap a window                                 |
| `getOpenWindows()`                                                       | Get the Map of open windows                            |
| `setupWindowControls(win)` / `makeDraggable(win)` / `makeResizable(win)` | Manual window setup helpers                            |
| `notify(title, message, type, duration, icon, appSource)`                | Send notification via window manager                   |
| `waitFor(win, condition, callback, timeoutMs)`                           | Run callback once a MutationObserver condition matches |

**`create()` options:**
`{ icon, iconColor, externalUrl, appId, isGame, autoMount, autoFocus, skipHeader, skipAutoSetup }`

### Filesystem API - `os.fs`

| Method                                                                                                                             | Purpose                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `read(path, options)`                                                                                                              | Read file content (options: `{ encoding: "binary" }`)    |
| `write(path, content, options)`                                                                                                    | Write file content (options: `{ encoding, kind, icon }`) |
| `readdir(path)` / `getFolder(path)`                                                                                                | Get directory contents                                   |
| `mkdir(path)`                                                                                                                      | Create directory recursively                             |
| `delete(path, name)`                                                                                                               | Delete file or directory                                 |
| `exists(path)`                                                                                                                     | Check if path exists                                     |
| `copy(source, destination)`                                                                                                        | Copy file/directory                                      |
| `rename(oldPath, newPath)`                                                                                                         | Rename file/directory                                    |
| `isFile(path)`                                                                                                                     | Check if path is a file                                  |
| `getFileKind(path)` / `getFileIcon(path)`                                                                                          | Get file kind / icon metadata                            |
| `getMetadata(path, name)` / `writeMeta(path, name, data)`                                                                          | Read / write item metadata                               |
| `createFile(path, name, content, kind, icon, faIcon)`                                                                              | Create file                                              |
| `createFolder(path, name)`                                                                                                         | Create folder                                            |
| `deleteItem(path, name)`                                                                                                           | Delete item (file or folder)                             |
| `renameItem(path, oldName, newName)`                                                                                               | Rename item                                              |
| `updateFile(path, name, content, meta)`                                                                                            | Update file (meta: `{ kind, icon }`)                     |
| `trashFile(path, name)`                                                                                                            | Move item to trash                                       |
| `getTrashItems()` / `restoreTrashItem(id)` / `restoreAllTrashItems()` / `deleteTrashItem(id)` / `emptyTrash()` / `getTrashCount()` | Trash management                                         |
| `writeBinaryFile(path, name, blob, kind, icon)`                                                                                    | Write binary file to blob storage                        |
| `readBinaryFile(path, name)` / `deleteBinaryFile(path, name)` / `renameBinaryFile(path, oldName, newName)`                         | Binary blob operations                                   |
| `calcDirSize(path)`                                                                                                                | Recursively compute `{ size, files, dirs }`              |
| `getUniqueFileName(path, name)`                                                                                                    | Generate a non-colliding file name                       |
| `dirname(path)` / `basename(path)` / `join(...parts)` / `resolveUserPath(path)` / `inferKind(filename)`                            | Path helpers                                             |
| `pickDirectory()` / `registerMount(handle, label)` / `unmount(label)` / `getMounts()`                                              | Native mount support                                     |
| `mountISO(path, name)` / `unmountISO(label)` / `getISOMounts()`                                                                    | ISO image mounts                                         |
| `setSession(name)`                                                                                                                 | Switch the active user session                           |
| `getFileContent(path, name)`                                                                                                       | Read file content (with kind)                            |

**Note:** Binary file methods use blob storage and require a separate `name` parameter.

### Notification API - `os.notify`

| Method                          | Purpose                                                                  |
| ------------------------------- | ------------------------------------------------------------------------ |
| `send(title, message, options)` | Show toast notification (options: `{ type, duration, icon, appSource }`) |
| `clear(id)`                     | Clear specific notification by ID                                        |
| `clearAll()`                    | Clear all notifications                                                  |
| `getAll()`                      | Get all notifications                                                    |
| `getCount()`                    | Get notification count                                                   |
| `setDoNotDisturb(enabled)`      | Set do-not-disturb mode                                                  |
| `getDoNotDisturb()`             | Get do-not-disturb status                                                |

### Tray API - `os.tray`

| Method                                  | Purpose                              |
| --------------------------------------- | ------------------------------------ |
| `register(winId, icon, label, options)` | Register window to system tray       |
| `unregister(winId)`                     | Remove window from system tray       |
| `updateIcon(winId, newIcon)`            | Update tray icon                     |
| `updateLabel(winId, newLabel)`          | Update tray label                    |
| `updateContextMenuItems(winId, items)`  | Update context menu items            |
| `sendToTray(winId)`                     | Hide window + taskbar → tray         |
| `restoreFromTray(winId)`                | Restore window + taskbar from tray   |
| `getTrayItems()`                        | Get Map of all tray items            |
| `isRegistered(winId)`                   | Check if window is registered        |
| `isInTray(winId)`                       | Check if window is currently in tray |
| `updateItemVisibility(winId, visible)`  | Update item visibility               |

**Tray Register options:**

- `resident: boolean` - App stays in tray permanently (cannot be restored to window)
- `showInTray: boolean` - App shows in tray icon area
- `onClick: function` - Callback when tray icon clicked
- `onQuit: function` - Callback when app is quit from tray
- `contextMenuItems: array` - Custom context menu items (objects with `label`, `action`, `icon`, `type`)
- `priority: number` - Sorting priority (higher = more prominent)

### App API - `os.app`

| Method                                                                | Purpose                                                                                  |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `launch(appId, options)`                                              | Launch app by ID                                                                         |
| `launchGame(appId, isSwf, options)`                                   | Launch game with SWF support                                                             |
| `openIframeApp(options)`                                              | Open an iframe-based web app                                                             |
| `close(winId)`                                                        | Close app by window ID                                                                   |
| `getInstance(key)` / `register(key, instance)`                        | Get / register app instance by `ServiceKeys` member                                      |
| `require(key)`                                                        | Get service by `ServiceKeys` member; **throws** if unregistered (use for mandatory deps) |
| `getRunningApps()`                                                    | Get list of running apps                                                                 |
| `getAllApps()`                                                        | Get all registered apps                                                                  |
| `getAppInfo(appId)` / `hasApp(appId)`                                 | Get app metadata / existence check                                                       |
| `searchApps(query)`                                                   | Search apps by title                                                                     |
| `lockSession()` / `lockToLoginScreen()`                               | Lock the current session                                                                 |
| `triggerAchievement(id)`                                              | Trigger an achievement                                                                   |
| `executeCommand(cmd)`                                                 | Run a command in the terminal                                                            |
| `setClipboardContent(value)`                                          | Write to the clipboard manager                                                           |
| `takeScreenshot(autoCapture)`                                         | Open screenshot app / capture                                                            |
| `registerCustomApp(appId, entry)` / `unregisterCustomApp(appId)`      | Manage custom apps                                                                       |
| `registerAppRuntime(appId, instance)` / `unregisterAppRuntime(appId)` | Runtime registry                                                                         |
| `openFileInApp(name, path)`                                           | Open a file in its default app                                                           |

### Events API - `os.events`

| Method                 | Purpose                    |
| ---------------------- | -------------------------- |
| `on(event, handler)`   | Register listener          |
| `off(event, handler)`  | Unregister listener        |
| `emit(event, data)`    | Fire event                 |
| `once(event, handler)` | Register one-time listener |

Use `BusEvents` constants from `src/core/EventBus.js` (re-exported by `framework.js`) instead of raw strings:
`WINDOW_CREATED`, `WINDOW_FOCUSED`, `WINDOW_MINIMIZED`, `WINDOW_CLOSED`, `WINDOW_FULLSCREEN`, `WINDOW_SNAPPED`,
`SETTINGS_CHANGED`, `APP_LAUNCHED`, `NOTIFY`, `ACHIEVEMENT_TRIGGER`, `TERMINAL_CMD_EXECUTED`, `WALLPAPER_CHANGED`,
`LOGIN_WALLPAPER_CHANGED`, `DESKTOP_ICON_ADDED`, `DESKTOP_ICON_REMOVED`, `WORKSPACE_SWITCHED`, `WORKSPACE_ADDED`,
`WORKSPACE_REMOVED`, `FILE_CHANGED`, `SESSION_INITIALIZED`, `SYSTEM_LOCKED`, `SYSTEM_UNLOCKED`, `CLIPBOARD_UPDATE`,
`CLIPBOARD_READ`, `CLIPBOARD_CLEAR`, `PROFILE_UPDATED`, `SOCIAL_PRESENCE_CHANGED`, `SOCIAL_DND_CHANGED`,
`TILING_MODE_CHANGED`, `TILING_LAYOUT_CHANGED`, `MODE_ENTERED`, `MODE_EXITED`

### Storage API - `os.storage` (synchronous)

| Method            | Purpose                        |
| ----------------- | ------------------------------ |
| `get(key)`        | Get value from storage         |
| `set(key, value)` | Set value in storage           |
| `remove(key)`     | Remove value from storage      |
| `clear()`         | Clear all storage              |
| `has(key)`        | Check if key exists in storage |

### Dialog API - `os.dialog`

| Method                                  | Return                    |
| --------------------------------------- | ------------------------- |
| `alert(title, message)`                 | `Promise<void>`           |
| `confirm(title, message)`               | `Promise<boolean>`        |
| `prompt(title, message, defaultValue?)` | `Promise<string \| null>` |
| `fileOpen(options?)`                    | `Promise<string \| null>` |
| `fileSave(options?)`                    | `Promise<string \| null>` |
| `openDirectory(options?)`               | `Promise<string \| null>` |

`FileDialogOptions`: `{ defaultFileName?: string; initialPath?: string }`

**Never use browser native alerts, prompts, or confirms. Always use `os.dialog.*`.**

### Ports API - `os.ports`

Named local ports for inter-app messaging (backed by `services/PortManager.js`): `register(port, handler, root)`,
`unregister(port)`, `get(port)`, `isRegistered(port)`, `list()`

### Tor API - `os.tor`

Anonymized networking through Tor (backed by `tor/TorManager.js`): `isReady`, `running`, `fetch(url)`,
`post(url, body)`, `request(method, url, headers, body, timeout)`, `createClient()`, `getStatus()`, `start(options)`,
`stop()`, `getLogs()`, `getSnowflakeUrl()`, `setSnowflakeUrl(url)`, `getFetchCount()`, `reconnect()`

### Tiling API - `os.tiling`

Window tiling mode control (backed by `modes/tiling/TilingManager.js`): `enabled`, `setEnabled(enabled)`,
`getEffectiveConfig()`, `updateConfig(changes)`, `applyBarSettings()`, `focusDirection(dir)`, `swapDirection(dir)`,
`resizeDirection(dir)`, `cycleFocus(forward)`, `toggleFloating()`, `toggleFullscreenOnTiled()`, `toggleSplitType()`,
`closeFocusedWindow()`

### Modes API - `os.modes`

Session modes: `isActive(id)`, `getActiveModes()`, `enter(id)`, `exit(id)`, `exitAll()`. `MODES` constant: `MODES.MAC`,
`MODES.TILING`, `MODES.CHROME_OS`, `MODES.STEAMDECK`, `MODES["3D"]`

### Achievements API - `os.achievements`

`trigger(id)`, `unlock(key)`, `incrementAppLaunched()`, `incrementGameLaunched()`,
`incrementCalculationDone()`, `incrementPowerProfileChange()`, `incrementSession()`, `incrementWallpaper()`,
`incrementTerminalCmd()`, `incrementFileUploaded()`, `triggerCommandExecution(command)`

### Account API - `os.account`

`client` (`signIn`, `signUp`, `signOut`, `getUser`), `signIn`, `signUp`, `signOut`, `isAccount()`, `isSynced()`,
`getInfo()`, `updateInfo(user)`, `reauth()`, `onAccountChange`, `getSession`, `formatSize`, and `sync` (`enabled()`,
`enable(on)`, `components()`, `toggleComponent(id, on)`, `getEnabledComponents()`, `buildBundle()`, `push()`, `pull()`)

### Direct service references

`os.windowManager`, `os.fileSystemManager`, `os.clipboardManager`, `os.desktopUI` expose raw services for advanced
integrations.

---

