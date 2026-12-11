import { $, $$, createElement } from "../../shared/domUtils.js";
import { os, StorageKeys } from "../../framework.js";
import { FileKind } from "../../shared/fileKindDetector.js";
import { BusEvents } from "../../core/EventBus.js";
import { Achievements } from "../../achievements.js";
import { showDynamicContextMenu } from "../../shared/contextMenu.js";
import {
  isFontFile,
  isISOFile,
  getExt,
} from "../../shared/fileKindDetector.js";
import {
  fileKindFromName,
  showFileProperties,
  isImageFile,
  readFontBlob,
  openFileWithApp,
} from "../../fileDisplay.js";
import { isVideoFile } from "../../shared/fileKindDetector.js";
import { getCompatibleApps, getDefaultApp } from "../../fileAssociations.js";
import { showChooseAppDialog } from "../../shared/chooseAppDialog.js";
import { applyFontFamily } from "../../settings/settingsApply.js";
import {
  decodeFileContent,
  isArchiveFile,
  downloadBlob,
} from "../../utils/utils.js";
import { saveToWallpapers } from "./upload.js";
import { showConflictDialog } from "../../shared/conflictDialog.js";
import { showConfirmDialog as showConfirmDialogDlg } from "./dialogs.js";
import { speak, ClippyAnimation } from "../../ai/clippy.js";
import { openFileConverter } from "../../utils/fileConverter.js";
import {
  getTargetFormats,
  detectCategory,
  convertFileBlob,
} from "../../utils/converterCore.js";
import { showTransferDialog } from "../../shared/transferDialog.js";
import {
  pasteToPath,
  downloadItems,
  createArchiveFromItems,
} from "./transfer.js";
import { startInlineRename, spawnInlineItem } from "./inlineRename.js";
import { SystemUtilities } from "../../system.js";
import { renderTrashView, showTrashView } from "./trash.js";
import { triggerFileUpload, handleFileUpload } from "./upload.js";
import {
  EXPLORER_DENSITIES,
  EXPLORER_ICON_SIZES,
  getExplorerPrefs,
  setExplorerDensity,
  setExplorerIconSize,
} from "./enhancements.js";

async function resolveConflictAction(name, applyToAllAction) {
  if (applyToAllAction) return { action: applyToAllAction, applyToAll: false };
  return showConflictDialog(name);
}

function isCursorFile(fileName) {
  const lower = fileName.toLowerCase();
  return lower.endsWith(".ani") || lower.endsWith(".cur");
}

function isCustomCursorActive() {
  return Boolean(os.storage.get(StorageKeys.cursorKey));
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function readCursorBlob(itemName, currentPath, fsRef) {
  try {
    const blob = await os.fs.readBinaryFile(currentPath, itemName);
    if (blob && blob.size) return blob;
  } catch {}
  const content = await fsRef.getFileContent(currentPath, itemName);
  if (content instanceof Blob && content.size) return content;
  return null;
}

async function readCursorDataUrl(itemName, currentPath, fsRef) {
  const blob = await readCursorBlob(itemName, currentPath, fsRef);
  if (!blob) return null;
  return blobToDataUrl(blob);
}

function applyPointerCursor(dataUrl) {
  os.storage.set(StorageKeys.cursorKey, dataUrl);
  document.body.style.cursor = `url("${dataUrl}"), auto`;
}

function resetPointerCursor() {
  os.storage.remove(StorageKeys.cursorKey);
  document.body.style.cursor = "";
}

async function setPointerFromFile(itemName, currentPath, fsRef) {
  try {
    const dataUrl = await readCursorDataUrl(itemName, currentPath, fsRef);
    if (!dataUrl) throw new Error("empty cursor");
    applyPointerCursor(dataUrl);
  } catch {
    os.dialog.alert("Error", "Could not set mouse pointer");
  }
}

function buildShortcutPayload(targetPath, targetName) {
  return JSON.stringify({ targetPath, targetName });
}

async function createItemShortcut(explorer, itemName, inst) {
  try {
    const targetPath = [...inst.currentPath, itemName].join("/");
    const payload = buildShortcutPayload(targetPath, itemName);
    const baseName = `${itemName}.shortcut.json`;
    const shortcutName = await os.fs.getUniqueFileName(
      inst.currentPath,
      baseName,
    );
    await os.fs.write([...inst.currentPath, shortcutName], payload);
    await explorer.renderInstance(inst);
    os.notify.send(`Shortcut created for "${itemName}"`);
  } catch {
    os.dialog.alert("Error", "Could not create shortcut");
  }
}

function showConfirmDialog({ title, message, confirmText, onConfirm }) {
  showConfirmDialogDlg({ title, message, confirmText, onConfirm });
}

async function openMarkdownPreview(explorer, fileName, inst) {
  try {
    const content = await decodeFileContent(
      await explorer.fs.getFileContent(inst.currentPath, fileName),
    );
    if (explorer.markdownApp?.open) {
      explorer.markdownApp.open(fileName, content, inst.currentPath.join("/"));
      speak("Opening markdown preview. Looking good!", ClippyAnimation.Show);
    } else {
      os.notify.send("Markdown app not available");
    }
  } catch (err) {
    os.notify.send(`Failed to open "${fileName}"`);
    console.error("Error opening markdown preview:", err);
  }
}

async function openMarkdownInNotepad(explorer, fileName, inst) {
  try {
    const content = await decodeFileContent(
      await explorer.fs.getFileContent(inst.currentPath, fileName),
    );
    if (explorer.notepadApp?.open) {
      explorer.notepadApp.open(fileName, content, inst.currentPath.join("/"));
      speak("Opening in Notepad. Time to edit!", ClippyAnimation.Writing);
    } else {
      os.notify.send("Notepad app not available");
    }
  } catch (err) {
    os.notify.send(`Failed to open "${fileName}"`);
    console.error("Error opening file in notepad:", err);
  }
}

async function openTextInNotepad(explorer, fileName, inst) {
  try {
    const content = await decodeFileContent(
      await explorer.fs.getFileContent(inst.currentPath, fileName),
    );
    if (explorer.notepadApp?.open) {
      explorer.notepadApp.open(fileName, content, inst.currentPath.join("/"));
      speak("Opening in Notepad. Time to edit!", ClippyAnimation.Writing);
    } else {
      os.notify.send("Notepad app not available");
    }
  } catch (err) {
    os.notify.send(`Failed to open "${fileName}"`);
    console.error("Error opening file in notepad:", err);
  }
}

function getConvertExtension(fileName) {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "";
}

function getConvertBaseName(fileName) {
  const idx = fileName.lastIndexOf(".");
  return idx > 0 ? fileName.slice(0, idx) : fileName;
}

function getConvertDefaults(category) {
  if (category === "image") return { quality: 90 };
  if (category === "audio") return { bitrate: "192k", channels: 2 };
  if (category === "video") return { videoCodec: "h264", audioCodec: "aac" };
  return {};
}

function toConvertBlob(content) {
  if (content instanceof Blob) return content;
  if (typeof content === "string") return new Blob([content]);
  return new Blob([]);
}

async function readConvertSource(explorer, dirParts, fileName) {
  try {
    const blob = await explorer.fs.readBinaryFile(dirParts, fileName);
    if (blob && blob.size) return blob;
  } catch {}
  try {
    const content = await explorer.fs.getFileContent(dirParts, fileName);
    if (content instanceof Blob && content.size) return content;
    if (typeof content === "string" && content.length)
      return new Blob([content]);
  } catch {}
  try {
    const blob = await os.fs.readBinaryFile(dirParts, fileName);
    if (blob && blob.size) return blob;
  } catch {}
  const fallback = await os.fs.getFileContent(dirParts, fileName);
  return toConvertBlob(fallback);
}

async function writeConvertResult(
  explorer,
  dirParts,
  baseName,
  targetFormat,
  result,
) {
  const candidate = `${baseName}.${targetFormat}`;
  let uniqueName = candidate;
  try {
    uniqueName = await os.fs.getUniqueFileName(dirParts, candidate);
  } catch {}
  if (result instanceof Blob) {
    try {
      await explorer.fs.writeBinaryFile(dirParts, uniqueName, result);
    } catch {
      await os.fs.writeBinaryFile(dirParts, uniqueName, result);
    }
  } else if (typeof result === "string") {
    try {
      await explorer.fs.createFile(dirParts, uniqueName, result);
    } catch {
      await os.fs.createFile(dirParts, uniqueName, result);
    }
  } else {
    throw new Error("Empty conversion result");
  }
  return uniqueName;
}

async function quickConvertSingle(explorer, dirParts, fileName, targetFormat) {
  const ext = getConvertExtension(fileName);
  const source = await readConvertSource(explorer, dirParts, fileName);
  const category = detectCategory(ext);
  let text = null;
  if (category === "text" || category === "structured") {
    try {
      text = source instanceof Blob ? await source.text() : String(source);
    } catch {
      text = String(source);
    }
  }
  const out = await convertFileBlob({
    blob: source,
    text,
    sourceExt: ext,
    targetFormat,
    options: getConvertDefaults(category),
  });
  const result =
    out instanceof Blob || typeof out === "string" ? out : out.blob || out.text;
  return writeConvertResult(
    explorer,
    dirParts,
    getConvertBaseName(fileName),
    targetFormat,
    result,
  );
}

async function quickConvertItems(explorer, inst, items, targetFormat) {
  const label = targetFormat.toUpperCase();
  const dialog = showTransferDialog({
    title: `Converting to ${label}`,
    total: items.length,
  });
  let doneCount = 0;
  let okCount = 0;
  const failedNames = [];
  const fallbackNames = [];
  for (const entryName of items) {
    dialog.update(doneCount, entryName);
    try {
      await quickConvertSingle(
        explorer,
        inst.currentPath,
        entryName,
        targetFormat,
      );
      okCount += 1;
    } catch {
      const entryCategory = detectCategory(getConvertExtension(entryName));
      if (entryCategory === "audio" || entryCategory === "video") {
        fallbackNames.push(entryName);
        openFileConverter(entryName, inst.currentPath, os, () =>
          explorer.renderInstance(inst),
        );
      } else {
        failedNames.push(entryName);
      }
    }
    doneCount += 1;
    dialog.update(
      doneCount,
      doneCount >= items.length ? "Finishing" : entryName,
    );
  }
  dialog.complete();
  await explorer.renderInstance(inst);
  if (failedNames.length === 0) {
    os.notify.send(
      "Convert to",
      `Converted ${okCount} ${okCount === 1 ? "file" : "files"} to ${label}`,
      {
        type: "success",
      },
    );
  } else if (okCount === 0 && fallbackNames.length === 0) {
    os.dialog.alert(
      "Convert to",
      `Could not convert ${failedNames.length} ${failedNames.length === 1 ? "file" : "files"}.`,
    );
  } else {
    os.notify.send(
      "Convert to",
      `Converted ${okCount} of ${items.length} files to ${label}`,
      { type: "info" },
    );
  }
}

async function readExplorerText(explorer, inst, fileName) {
  let content;
  try {
    content = await explorer.fs.getFileContent(inst.currentPath, fileName);
  } catch {
    content = await os.fs.getFileContent(inst.currentPath, fileName);
  }
  return decodeFileContent(content);
}

function getCustomDesktopData(text) {
  if (!text) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const appId = data.app || data.appId || "";
  const isCustomApp =
    Boolean(data.isCustomApp) ||
    (typeof appId === "string" && appId.startsWith("custom-"));
  return isCustomApp ? data : null;
}

export async function showFileContextMenu(explorer, e, itemName, isFile, inst) {
  e.preventDefault();
  e.stopPropagation();

  const folderData = inst.cachedFolder || {};
  const itemData = folderData[itemName] || {};
  const insideSystem =
    Array.isArray(inst.currentPath) && inst.currentPath[0] === "System";

  let customDesktopData = null;
  if (isFile && itemName.toLowerCase().endsWith(".desktop")) {
    try {
      customDesktopData = getCustomDesktopData(
        await readExplorerText(explorer, inst, itemName),
      );
    } catch {}
  }

  showDynamicContextMenu(e, (menu, item, hr, submenu) => {
    if (isFile) {
      const defaultApp = getDefaultApp(itemName);
      menu.appendChild(
        item(
          "Open",
          () => explorer.openItemForInstance(inst, itemName, true),
          defaultApp?.icon || "fa-file-alt",
        ),
      );
      menu.appendChild(
        submenu(
          "Open with",
          (subMenuEl, subItem, subHr) => {
            const apps = getCompatibleApps(itemName);
            for (const app of apps) {
              subMenuEl.appendChild(
                subItem(
                  app.title,
                  () =>
                    openFileWithApp(app.appId, {
                      name: itemName,
                      path: inst.currentPath,
                    }),
                  app.icon,
                ),
              );
            }
            subMenuEl.appendChild(subHr());
            subMenuEl.appendChild(
              subItem(
                "Choose another app",
                () =>
                  showChooseAppDialog({
                    ext: getExt(itemName),
                    name: itemName,
                    path: inst.currentPath,
                  }),
                "fa-sliders-h",
              ),
            );
          },
          "fa-share-alt",
        ),
      );
      menu.appendChild(hr());
      if (insideSystem && itemData.overridden) {
        menu.appendChild(
          item(
            "Restore Original",
            () => {
              showConfirmDialog({
                title: "Restore Original",
                message: `Discard your edits and restore "${itemName}" to its original version?`,
                confirmText: "Restore",
                onConfirm: async () => {
                  try {
                    await os.fs.delete(inst.currentPath, itemName);
                    await explorer.renderInstance(inst);
                    os.notify.send(`Restored original "${itemName}"`, {
                      type: "success",
                    });
                  } catch {
                    os.notify.send(`Could not restore "${itemName}"`);
                  }
                },
              });
            },
            "fa-rotate-left",
          ),
        );
      }
    }

    if (isFile && itemName.toLowerCase().endsWith(".md")) {
      menu.appendChild(
        item(
          "Preview",
          () => openMarkdownPreview(explorer, itemName, inst),
          "fa-eye",
        ),
      );
      menu.appendChild(
        item(
          "Edit with Notepad",
          () => openMarkdownInNotepad(explorer, itemName, inst),
          "fa-edit",
        ),
      );
      menu.appendChild(hr());
    } else if (isFile && itemName.toLowerCase().endsWith(".desktop")) {
      menu.appendChild(
        item(
          "Edit with Notepad",
          () => openTextInNotepad(explorer, itemName, inst),
          "fa-edit",
        ),
      );
      menu.appendChild(hr());
    } else if (isFile && fileKindFromName(itemName) === FileKind.TEXT) {
      menu.appendChild(
        item(
          "Edit with Notepad",
          () => openTextInNotepad(explorer, itemName, inst),
          "fa-edit",
        ),
      );
      menu.appendChild(hr());
    } else {
      if (!isFile) {
        menu.appendChild(
          item(
            "Open Folder",
            () => explorer.openItemForInstance(inst, itemName, false),
            "fa-folder-open",
          ),
        );
        menu.appendChild(
          item(
            "Open in New Window",
            () => {
              const fullPath = [...inst.currentPath, itemName];
              explorer.open(fullPath);
            },
            "fa-external-link-alt",
          ),
        );
        const quickAccess =
          os.storage.get(StorageKeys.explorerQuickAccess) || [];
        const relPath = [...inst.currentPath, itemName].join("/");
        const isPinned = quickAccess.some((p) => p.path === relPath);
        menu.appendChild(
          item(
            isPinned ? "Unpin from Quick Access" : "Pin to Quick Access",
            () => {
              if (isPinned) {
                const filtered = quickAccess.filter((p) => p.path !== relPath);
                os.storage.set(StorageKeys.explorerQuickAccess, filtered);
              } else {
                quickAccess.push({ path: relPath, label: itemName });
                os.storage.set(StorageKeys.explorerQuickAccess, quickAccess);
              }
              const win = $("#" + inst.winId);
              if (win) explorer.sidebarRebuild(win, inst);
            },
            "fa-thumbtack",
          ),
        );
      }
      menu.appendChild(hr());
    }

    const effectiveItems =
      inst.selectedItems.size > 1 && inst.selectedItems.has(itemName)
        ? [...inst.selectedItems]
        : [itemName];
    const convertableItems = effectiveItems.filter((entryName) =>
      detectCategory(getConvertExtension(entryName)),
    );

    if (isFile && convertableItems.length > 0) {
      const firstExt = getConvertExtension(convertableItems[0]);
      const rawTargets = getTargetFormats(firstExt);
      const convertTargets = Array.isArray(rawTargets)
        ? rawTargets.filter((target) => target !== firstExt)
        : [];
      if (convertTargets.length > 0) {
        menu.appendChild(
          submenu(
            convertableItems.length > 1
              ? `Convert ${convertableItems.length} items to`
              : "Convert to",
            (subMenuEl, subItem, subHr) => {
              for (const target of convertTargets) {
                subMenuEl.appendChild(
                  subItem(target.toUpperCase(), () => {
                    quickConvertItems(explorer, inst, convertableItems, target);
                  }),
                );
              }
              subMenuEl.appendChild(subHr());
              subMenuEl.appendChild(
                subItem(
                  "Convert / Transform...",
                  () => {
                    convertableItems.forEach((convertItem) => {
                      openFileConverter(
                        convertItem,
                        inst.currentPath,
                        os,
                        () => {
                          explorer.renderInstance(inst);
                        },
                      );
                    });
                  },
                  "fa-exchange-alt",
                ),
              );
            },
            "fa-exchange-alt",
          ),
        );
        menu.appendChild(hr());
      }
    }

    menu.appendChild(
      item(
        "Copy",
        () => explorer.clipboardAction("copy", inst, itemName, isFile),
        "fa-copy",
      ),
    );
    if (!insideSystem) {
      menu.appendChild(
        item(
          "Cut",
          () => explorer.clipboardAction("cut", inst, itemName, isFile),
          "fa-cut",
        ),
      );
    }

    const cb = explorer.getClipboard();
    if (cb) {
      menu.appendChild(
        item(
          "Paste",
          async () => {
            await pasteToPath(explorer, inst.currentPath, inst);
          },
          "fa-paste",
        ),
      );
    }

    menu.appendChild(hr());

    menu.appendChild(
      item(
        "Download",
        async () => {
          await downloadItems(explorer, itemName, isFile, inst);
        },
        "fa-download",
      ),
    );
    menu.appendChild(
      item(
        "Compress to Zip file",
        async () => {
          await createArchiveFromItems(explorer, itemName, isFile, inst);
        },
        "fa-file-archive",
      ),
    );
    menu.appendChild(hr());

    if (!insideSystem) {
      menu.appendChild(
        item(
          "Delete",
          () => {
            const effItems =
              inst.selectedItems.size > 1 && inst.selectedItems.has(itemName)
                ? [...inst.selectedItems]
                : [itemName];
            for (const name of effItems) {
              os.fs.trashFile(inst.currentPath, name);
            }
            explorer.renderInstance(inst);
            os.notify.send(
              `${effItems.length} ${effItems.length > 1 ? "items" : "item"} moved to trash`,
            );
          },
          "fa-trash-alt",
        ),
      );

      menu.appendChild(
        item(
          "Delete Permanently",
          () => {
            const effItems =
              inst.selectedItems.size > 1 && inst.selectedItems.has(itemName)
                ? [...inst.selectedItems]
                : [itemName];
            const msg =
              effItems.length > 1
                ? `Permanently delete ${effItems.length} items? This cannot be undone.`
                : `Permanently delete "${itemName}"? This cannot be undone.`;
            showConfirmDialog({
              title: "Delete Permanently",
              message: msg,
              confirmText: "Delete",
              onConfirm: async () => {
                for (const name of effItems) {
                  await os.fs.delete(inst.currentPath, name);
                }
                await explorer.renderInstance(inst);
                os.notify.send(
                  `${effItems.length} ${effItems.length > 1 ? "items" : "item"} permanently deleted`,
                );
              },
            });
          },
          "fa-times-circle",
        ),
      );

      menu.appendChild(
        item(
          "Rename",
          () => {
            const win = $(`#${inst.winId}`);
            const view = win && $(`#${inst.winId}-view`, win);
            const itemEl =
              view &&
              $$(".file-item", view).find(
                (el) => el.querySelector("span")?.textContent === itemName,
              );
            if (itemEl) {
              startInlineRename(explorer, itemEl, itemName, inst);
            }
          },
          "fa-edit",
        ),
      );
    }

    if (isFile && (isImageFile(itemName) || isVideoFile(itemName))) {
      const getContent = async () => {
        const content = await explorer.fs.getFileContent(
          inst.currentPath,
          itemName,
        );
        if (content instanceof Blob) {
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(content);
          });
        }
        return content;
      };

      menu.appendChild(hr());
      const isVideoWallpaper = isVideoFile(itemName);
      menu.appendChild(
        item(
          "Set as Wallpaper",
          async () => {
            try {
              const content = await getContent();
              await SystemUtilities.setWallpaper(content);
            } catch (err) {
              console.error("Set wallpaper error:", err);
              os.dialog.alert("Error", "Could not set wallpaper");
            }
          },
          isVideoWallpaper ? "fa-video" : "fa-image",
        ),
      );
      menu.appendChild(
        item(
          "Save as Wallpaper",
          async () => {
            try {
              const content = await getContent();
              const kind = fileKindFromName(itemName);
              await saveToWallpapers(
                explorer,
                itemName,
                content,
                kind,
                "@content",
              );
            } catch (err) {
              console.error("Save wallpaper error:", err);
              os.dialog.alert("Error", "Could not save wallpaper");
            }
          },
          "fa-save",
        ),
      );
    }

    if (isFile && isFontFile(itemName)) {
      menu.appendChild(hr());
      menu.appendChild(
        item(
          "Set as System Font",
          async () => {
            try {
              const blob = await readFontBlob(
                itemName,
                inst.currentPath,
                explorer.fs,
              );
              if (!blob || !blob.size)
                throw new Error("Could not read font file");
              const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
              const ext = itemName.split(".").pop().toLowerCase();
              const formatMap = {
                ttf: "truetype",
                otf: "opentype",
                woff: "woff",
                woff2: "woff2",
              };
              const fontFamily = itemName.replace(/\.[^.]+$/, "");
              const customFontData = {
                family: fontFamily,
                stack: `"${fontFamily}", sans-serif`,
                url: dataUrl,
                format: formatMap[ext] || "truetype",
                weight: "normal",
              };
              os.storage.set(StorageKeys.fontFamily, "__custom__");
              os.storage.set(StorageKeys.customFont, customFontData);
              applyFontFamily("custom", customFontData);
              os.events.emit(BusEvents.ACHIEVEMENT_TRIGGER, {
                achievementId: Achievements.FontCustomizer,
              });
            } catch (err) {
              console.error("Set system font error:", err);
              os.dialog.alert("Error", "Could not set system font");
            }
          },
          "fa-font",
        ),
      );
    }

    if (isFile && (isArchiveFile(itemName) || isISOFile(itemName))) {
      menu.appendChild(hr());
      menu.appendChild(
        item(
          "Extract Here",
          () => {
            const cb = () => {
              explorer.renderInstance(inst);
            };
            if (isISOFile(itemName)) {
              explorer.archiveExtractor.extractISO(
                itemName,
                inst.currentPath,
                cb,
              );
            } else {
              explorer.archiveExtractor.extract(itemName, inst.currentPath, cb);
            }
          },
          "fa-box-open",
        ),
      );
    }

    menu.appendChild(
      item(
        "Create shortcut",
        () => {
          createItemShortcut(explorer, itemName, inst);
        },
        "fa-link",
      ),
    );

    if (isFile && isCursorFile(itemName)) {
      menu.appendChild(
        item(
          "Set as mouse pointer",
          () => {
            setPointerFromFile(itemName, inst.currentPath, explorer.fs);
          },
          "fa-mouse-pointer",
        ),
      );
    }

    if (isCustomCursorActive()) {
      menu.appendChild(
        item("Reset mouse pointer", () => resetPointerCursor(), "fa-undo"),
      );
    }

    menu.appendChild(
      item(
        "Properties",
        async () => {
          await showFileProperties(
            [...inst.currentPath, itemName],
            itemName,
            !isFile,
            () => explorer.renderInstance(inst),
          );
        },
        "fa-info-circle",
      ),
    );
  });
}

export function showBackgroundContextMenu(explorer, e, inst) {
  e.preventDefault();
  e.stopPropagation();
  const hasClipboard = !!explorer.getClipboard();

  if (inst.isTrashView) {
    showDynamicContextMenu(e, (menu, item, hr) => {
      menu.appendChild(
        item(
          "Restore All",
          () => {
            const view = $(`#${inst.winId}-view`, $(`#${inst.winId}`));
            os.fs.restoreAllTrashItems().then(() => {
              if (view)
                renderTrashView(explorer, inst, view, $(`#${inst.winId}`));
              os.notify.send("All items restored from trash");
            });
          },
          "fa-undo",
        ),
      );
      menu.appendChild(
        item(
          "Empty Trash",
          () => {
            os.dialog
              .confirm(
                "Empty Trash",
                "Empty the trash for good? You can't undo this.",
              )
              .then((confirmed) => {
                if (!confirmed) return;
                const view = $(`#${inst.winId}-view`, $(`#${inst.winId}`));
                os.fs.emptyTrash().then(() => {
                  if (view)
                    renderTrashView(explorer, inst, view, $(`#${inst.winId}`));
                  os.notify.send("Trash emptied");
                });
              });
          },
          "fa-trash-alt",
        ),
      );
      menu.appendChild(hr());
      menu.appendChild(
        item(
          "Refresh",
          () => {
            const view = $(`#${inst.winId}-view`, $(`#${inst.winId}`));
            if (view)
              renderTrashView(explorer, inst, view, $(`#${inst.winId}`));
          },
          "fa-sync-alt",
        ),
      );
    });
    return;
  }

  showDynamicContextMenu(e, (menu, item, hr) => {
    const insideSystem =
      Array.isArray(inst.currentPath) && inst.currentPath[0] === "System";
    if (!insideSystem) {
      menu.appendChild(
        item(
          "Upload files",
          () => {
            triggerFileUpload(explorer, inst);
          },
          "fa-file-upload",
        ),
      );
      menu.appendChild(
        item(
          "Add Folder",
          () => {
            const input = createElement("input");
            input.type = "file";
            input.multiple = true;
            input.setAttribute("webkitdirectory", "");
            input.addEventListener("change", async () => {
              const files = Array.from(input.files);
              if (!files.length) return;
              const win = $("#" + inst.winId);
              await handleFileUpload(explorer, files, true, win, inst);
            });
            input.click();
          },
          "fa-folder-plus",
        ),
      );
      menu.appendChild(
        item(
          "New File",
          () => {
            spawnInlineItem(explorer, inst, true);
          },
          "fa-file-medical",
        ),
      );
      menu.appendChild(
        item(
          "New Folder",
          () => {
            spawnInlineItem(explorer, inst, false);
          },
          "fa-folder-plus",
        ),
      );
    }
    if (!insideSystem && hasClipboard) {
      menu.appendChild(hr());
      menu.appendChild(
        item(
          "Paste",
          async () => {
            await pasteToPath(explorer, inst.currentPath, inst);
          },
          "fa-paste",
        ),
      );
    }
    if (!insideSystem) {
      menu.appendChild(hr());
      menu.appendChild(
        item(
          "Mount Directory...",
          async () => {
            try {
              const handle = await os.fs.pickDirectory();
              const label = await os.dialog.prompt(
                "Mount Directory",
                `Name for "${handle.name}":`,
                handle.name,
              );
              if (!label || !label.trim()) return;
              os.fs.registerMount(handle, label.trim());
              os.notify.send(`Mounted "${label.trim()}"`, { type: "success" });
              const win = $(`#${inst.winId}`);
              if (win) {
                explorer.renderMountsInSidebar(win, inst);
              }
              await explorer.renderInstance(inst);
            } catch (err) {
              if (err.name !== "AbortError" && err.name !== "SecurityError") {
                os.dialog.alert(
                  "Mount Error",
                  err.message || "Failed to mount directory",
                );
              }
            }
          },
          "fa-hdd",
        ),
      );
      menu.appendChild(hr());
    }
    menu.appendChild(
      item("Sort by", () => showSortSubmenu(explorer, inst), "fa-sort"),
    );
    menu.appendChild(
      item("Density", () => showDensitySubmenu(explorer, inst), "fa-list"),
    );
    menu.appendChild(
      item(
        "Icon size",
        () => showIconSizeSubmenu(explorer, inst),
        "fa-th-large",
      ),
    );
    menu.appendChild(
      item(
        "Open in Terminal",
        () => {
          const sessionKey = explorer.fs?.sessionKey || "guest";
          const termPath = ["ys", "users", sessionKey, ...inst.currentPath];
          os.app.launch("terminalApp", { initialPath: termPath });
        },
        "fa-terminal",
      ),
    );
    menu.appendChild(
      item("Refresh", () => explorer.renderInstance(inst), "fa-sync-alt"),
    );
  });
}

function showSortSubmenu(explorer, inst) {
  const currentSort = inst.sortBy || "name";
  const currentDir = inst.sortDir || "asc";
  const options = [
    { key: "name", label: "Name", icon: "fa-font" },
    { key: "mtime", label: "Date modified", icon: "fa-calendar" },
    { key: "kind", label: "Type", icon: "fa-tag" },
    { key: "size", label: "Size", icon: "fa-weight" },
  ];
  showDynamicContextMenu(
    {
      clientX: window.event?.clientX || 0,
      clientY: window.event?.clientY || 0,
    },
    (menu, item, hr) => {
      for (const opt of options) {
        menu.appendChild(
          item(
            `${opt.label} ${currentSort === opt.key ? (currentDir === "asc" ? " ↑" : " ↓") : ""}`,
            () => {
              if (currentSort === opt.key) {
                inst.sortDir = currentDir === "asc" ? "desc" : "asc";
              } else {
                inst.sortBy = opt.key;
                inst.sortDir = "asc";
              }
              explorer.renderInstance(inst);
            },
            opt.icon,
          ),
        );
      }
    },
  );
}

function capitalizePrefsLabel(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function showDensitySubmenu(explorer, inst) {
  const densityIcons = {
    compact: "fa-compress-alt",
    normal: "fa-list",
    comfortable: "fa-expand-alt",
  };
  const currentDensity = getExplorerPrefs().density;
  showDynamicContextMenu(
    {
      clientX: window.event?.clientX || 0,
      clientY: window.event?.clientY || 0,
    },
    (menu, item, hr) => {
      for (const density of EXPLORER_DENSITIES) {
        menu.appendChild(
          item(
            `${capitalizePrefsLabel(density)}${currentDensity === density ? " ✓" : ""}`,
            () => setExplorerDensity(density),
            densityIcons[density] || "fa-list",
          ),
        );
      }
    },
  );
}

function showIconSizeSubmenu(explorer, inst) {
  const currentIconSize = getExplorerPrefs().iconSize;
  showDynamicContextMenu(
    {
      clientX: window.event?.clientX || 0,
      clientY: window.event?.clientY || 0,
    },
    (menu, item, hr) => {
      for (const iconSize of EXPLORER_ICON_SIZES) {
        menu.appendChild(
          item(
            `${capitalizePrefsLabel(iconSize)}${currentIconSize === iconSize ? " ✓" : ""}`,
            () => setExplorerIconSize(iconSize),
            "fa-th-large",
          ),
        );
      }
    },
  );
}

export function showSidebarItemContextMenu(explorer, e, path, label, inst) {
  e.preventDefault();
  e.stopPropagation();

  const quickAccess = os.storage.get(StorageKeys.explorerQuickAccess) || [];
  const isPinned = quickAccess.some((p) => p.path === path);
  const defaultQuickPaths = new Set([
    "",
    "Desktop",
    "Documents",
    "Downloads",
    "Pictures",
    "Music",
    "Videos",
  ]);
  const isDefault = defaultQuickPaths.has(path);
  const hiddenDefaults = new Set(
    os.storage.get(StorageKeys.explorerQuickAccessHidden) || [],
  );
  const isDefaultHidden = isDefault && hiddenDefaults.has(path);

  showDynamicContextMenu(e, (menu, item, hr) => {
    menu.appendChild(
      item(
        "Open",
        () => explorer.navigateInstance(inst, path.split("/").filter(Boolean)),
        "fa-folder-open",
      ),
    );
    menu.appendChild(
      item(
        "Open in New Window",
        () => {
          explorer.open([...path.split("/").filter(Boolean)]);
        },
        "fa-external-link-alt",
      ),
    );
    menu.appendChild(hr());
    if (isDefault) {
      menu.appendChild(
        item(
          isDefaultHidden ? "Add to Quick Access" : "Remove from Quick Access",
          () => {
            const hiddenDefaultsList =
              os.storage.get(StorageKeys.explorerQuickAccessHidden) || [];
            if (isDefaultHidden) {
              os.storage.set(
                StorageKeys.explorerQuickAccessHidden,
                hiddenDefaultsList.filter((p) => p !== path),
              );
            } else {
              if (!hiddenDefaultsList.includes(path))
                hiddenDefaultsList.push(path);
              os.storage.set(
                StorageKeys.explorerQuickAccessHidden,
                hiddenDefaultsList,
              );
            }
            const win = $("#" + inst.winId);
            if (win) explorer.sidebarRebuild(win, inst);
          },
          "fa-thumbtack",
        ),
      );
    } else {
      menu.appendChild(
        item(
          isPinned ? "Unpin from Quick Access" : "Pin to Quick Access",
          () => {
            if (isPinned) {
              const filtered = quickAccess.filter((p) => p.path !== path);
              os.storage.set(StorageKeys.explorerQuickAccess, filtered);
            } else {
              quickAccess.push({ path, label });
              os.storage.set(StorageKeys.explorerQuickAccess, quickAccess);
            }
            const win = $("#" + inst.winId);
            if (win) explorer.sidebarRebuild(win, inst);
          },
          "fa-thumbtack",
        ),
      );
    }
    menu.appendChild(hr());
    menu.appendChild(
      item(
        "Copy Path",
        () => {
          const fullPath = "/" + path.split("/").filter(Boolean).join("/");
          navigator.clipboard.writeText(fullPath).catch(() => {});
        },
        "fa-copy",
      ),
    );
  });
}

export function showTrashContextMenu(explorer, e, inst) {
  e.preventDefault();
  e.stopPropagation();

  showDynamicContextMenu(e, (menu, item, hr) => {
    const isTrashView = inst.isTrashView;
    if (isTrashView) {
      menu.appendChild(
        item(
          "Restore All",
          () => {
            os.fs.restoreAllTrashItems().then(() => {
              const win = $(`#${inst.winId}`);
              const view = win && $(`#${inst.winId}-view`, win);
              if (view) {
                renderTrashView(explorer, inst, view, win);
              }
              os.notify.send("All items restored from trash");
            });
          },
          "fa-undo",
        ),
      );
      menu.appendChild(
        item(
          "Empty Trash",
          () => {
            os.dialog
              .confirm(
                "Empty Trash",
                "Empty the trash for good? You can't undo this.",
              )
              .then((confirmed) => {
                if (!confirmed) return;
                os.fs.emptyTrash().then(() => {
                  const win = $(`#${inst.winId}`);
                  const view = win && $(`#${inst.winId}-view`, win);
                  if (view) {
                    renderTrashView(explorer, inst, view, win);
                  }
                  os.notify.send("Trash emptied");
                });
              });
          },
          "fa-trash-alt",
        ),
      );
    } else {
      menu.appendChild(
        item(
          "Open Trash",
          () => {
            showTrashView(explorer, inst);
          },
          "fa-trash",
        ),
      );
      menu.appendChild(
        item(
          "Empty Trash",
          () => {
            os.dialog
              .confirm(
                "Empty Trash",
                "Empty the trash for good? You can't undo this.",
              )
              .then((confirmed) => {
                if (!confirmed) return;
                os.fs.emptyTrash().then(() => {
                  os.notify.send("Trash emptied");
                });
              });
          },
          "fa-trash-alt",
        ),
      );
    }
    menu.appendChild(hr());
    menu.appendChild(
      item("Refresh", () => explorer.renderInstance(inst), "fa-sync-alt"),
    );
  });
}
