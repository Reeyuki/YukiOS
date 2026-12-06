## Shared Utilities - `src/shared/`

Always prefer these over reimplementing logic.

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

### `conflictDialog.js`

| Function                       | Return                                                              |
| ------------------------------ | ------------------------------------------------------------------- |
| `showConflictDialog(fileName)` | `Promise<{ action, applyToAll }>` - action: `replace`/`keep`/`skip` |

### Other shared helpers

| File                    | Exports                                                                                                                                                                                                                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contextMenu.js`        | `showContextMenu`, `showDynamicContextMenu`, `showStartStyleMenu`, `positionMenu`, `bindDismissal`, `hideMenu`, `refreshIcons`                                                                                                                                                            |
| `assetResolver.js`      | `resolveUrl`, `resolveYukiAsset`, `fetchHtmlAsBlobUrl`, `resolveIconUrl`, `resolveWallpaperUrl`, `resolveGhUrl`, `resolveNpmUrl`, `isCdnGhUrl`, `isCdnHostname`, `getCurrentCdnRepoBase`, `initializeMirrors`, `CDN_MIRRORS`                                                              |
| `fileKindDetector.js`   | `FileKind`, `fileKindFromName`, `getExt`, plus extension arrays: `IMAGE_EXTS`, `VIDEO_EXTS`, `AUDIO_EXTS`, `OFFICE_EXTS`, `CODE_EXTS`, `TEXT_EXTS`, `HTML_EXTS`, `MARKDOWN_EXTS`, `ZIP_EXTS`, `ISO_EXTS`, `EXE_EXTS`, `SWF_EXTS`, `EBOOK_EXTS`, `FONT_EXTS`, `DISK_EXTS`, `SHORTCUT_EXTS` |
| `cdnConfig.js`          | `CDN_CONFIG`, `getLibraryUrl`, `getRepoUrl`                                                                                                                                                                                                                                               |
| `iconUtils.js`          | `isFontAwesomeIcon`, `resolveIconHtml`, `resolveDesktopIcon`                                                                                                                                                                                                                              |
| `platformUtils.js`      | `isMobile`, `isTouchDevice`                                                                                                                                                                                                                                                               |
| `coreMap.js`            | `CORE_EXTENSIONS`, `EXT_TO_CORE`, `ROM_EXTS`                                                                                                                                                                                                                                              |
| `weatherCodes.js`       | `WEATHER_CODES`, `getWeatherIcon`, `getWeatherInfo`                                                                                                                                                                                                                                       |
| `dialogs.js`            | `showAlert`, `showPrompt`, `showConfirm`, `customAlert`, `customPrompt`, `customConfirm`, `showCdnPrompt`                                                                                                                                                                                 |
| `dragUtils.js`          | `makeDraggable`, `makeResizable`                                                                                                                                                                                                                                                          |
| `selectMenu.js`         | `renderSelectMenu`, `getSelectMenuValue`, `setSelectMenuValue`, `bindSelectMenu`                                                                                                                                                                                                          |
| `rangeSlider.js`        | `renderRangeSlider`, `getRangeSliderValue`, `setRangeSliderValue`, `bindRangeSlider`                                                                                                                                                                                                      |
| `themeEngine.js`        | `getAllThemes`, `getBasicThemes`, `getSpecialThemes`, `getFeaturedThemes`, `getThemeByValue`, `getThemeColors`, `addCustomTheme`, `getCustomThemes`                                                                                                                                       |
| `themeContract.js`      | `buildThemeContract`, `themeToContract`, `contractToThemeData`, `themeShareCode`, `parseShareCode`, `sanitizeThemeContract`                                                                                                                                                               |
| `themeEffects.js`       | `getStoredEffects`, `applyThemeEffects`, `clearThemeEffects`, `initThemeEffects`, `collectCurrentEffects`                                                                                                                                                                                 |
| `themeHubApi.js`        | `listThemes`, `getTheme`, `publishTheme`, `voteTheme`, `trackInstall`, `reportTheme`, `unpublishTheme`                                                                                                                                                                                    |
| `performanceManager.js` | `performanceManager`                                                                                                                                                                                                                                                                      |
| `wispConfig.js`         | `DEFAULT_WISP_URL`, `WISP_SERVERS`, `getWispUrl`                                                                                                                                                                                                                                          |
| `emulatorBase.js`       | `saveEmulatorFile`, `renderEmulatorFileList`, `handleEmulatorUpload`, `buildLoadingStateHTML`, `buildErrorHTML`, `setLog`, `normalizePath`, `fileNameToDisplayName`                                                                                                                       |
| `functionUtils.js`      | `isFunction`, `hasMethod`, `callIfFunction`                                                                                                                                                                                                                                               |
| `liveStats.js`          | `renderLiveStats`                                                                                                                                                                                                                                                                         |
| `fileTooltip.js`        | `scheduleFileTooltip`, `scheduleAppTooltip`, `hideFileTooltip`                                                                                                                                                                                                                            |
| `virtualFsNet.js`       | `splitPath`, `joinPath`, `getMimeType`, `isDirEntry`, `isTextContentType`, `isVirtualFsInput`, `isLocalhostInput`, `parseLocalhostTarget`, `parseLocalTarget`, `readOsTheme`, `buildFsInterceptScript`, `buildDirectoryHtml`                                                              |
| `aboutDialog.js`        | `showAboutDialog`                                                                                                                                                                                                                                                                         |
| `windowHeader.js`       | `buildWindowHeader`, `buildWindowIconHtml`                                                                                                                                                                                                                                                |
| `chooseAppDialog.js`    | `showChooseAppDialog`                                                                                                                                                                                                                                                                     |
| `customColorsDialog.js` | `openCustomColorsDialog`, `getStoredCustomColors`, `applyCustomColors`, `clearCustomColors`, `pickCustomColors`                                                                                                                                                                           |
| `desktopShortcuts.js`   | `isAppOnDesktop`, `addAppToDesktop`, `launchAppFromDesktop`                                                                                                                                                                                                                               |
| `appContextActions.js`  | `isAppPinnedToTaskbar`, `toggleTaskbarPin`, `showAppProperties`, `isAppFavorite`, `toggleAppFavorite`                                                                                                                                                                                     |
| `calendarUtils.js`      | Calendar date helpers                                                                                                                                                                                                                                                                     |

---

