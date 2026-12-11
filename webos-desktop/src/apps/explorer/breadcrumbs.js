import { os } from "../../framework.js";
import { showDynamicContextMenu } from "../../shared/contextMenu.js";
import {
  $,
  bindEvent,
  createElement,
  setHTML,
  setText,
} from "../../shared/domUtils.js";
import { copyExplorerText, showExplorerToast } from "./enhancements.js";

const breadcrumbNavigators = new WeakMap();

export function bindExplorerBreadcrumbs(win, inst, navigateTo, openInNewTab) {
  const input = $(`#${inst.winId}-path`, win);
  if (!input || !input.parentElement) return;
  breadcrumbNavigators.set(win, { navigateTo, openInNewTab });
  const parent = input.parentElement;
  const existing = $(".explorer-breadcrumbs", parent);
  if (existing) {
    syncExplorerBreadcrumbs(win, inst);
    return;
  }
  const container = createElement("div", { className: "explorer-breadcrumbs" });
  parent.insertBefore(container, input);
  input.hidden = true;
  if (!container.dataset.breadcrumbsBound) {
    container.dataset.breadcrumbsBound = "true";
    bindEvent(container, "click", (event) => {
      if (event.target.closest(".explorer-crumb")) return;
      container.hidden = true;
      input.hidden = false;
      input.focus();
    });
    bindEvent(input, "blur", () => {
      input.hidden = true;
      container.hidden = false;
      syncExplorerBreadcrumbs(win, inst);
    });
  }
  syncExplorerBreadcrumbs(win, inst);
}

export function syncExplorerBreadcrumbs(win, inst) {
  const input = $(`#${inst.winId}-path`, win);
  if (!input || !input.parentElement) return;
  const container = $(".explorer-breadcrumbs", input.parentElement);
  if (!container) return;
  setHTML(container, "");
  const crumbs = [{ label: "Home", path: [] }];
  if (inst.isTrashView) {
    crumbs.push({ label: "Trash", path: null });
  } else if (inst.isDiskView) {
    crumbs.push({ label: "Local Disk (C:)", path: null });
  } else {
    const currentPath = inst.currentPath || [];
    currentPath.forEach((segment, index) => {
      crumbs.push({ label: segment, path: currentPath.slice(0, index + 1) });
    });
  }
  crumbs.forEach((crumb) => {
    const element = createElement("span", { className: "explorer-crumb" });
    const crumbPath = crumb.path !== null ? [...crumb.path] : null;
    const crumbLabel = crumb.label;
    setText(element, crumbLabel);
    const title = crumbPath ? `/${crumbPath.join("/")}` : `/${crumbLabel}`;
    element.setAttribute("title", title);
    if (crumbPath !== null) {
      bindEvent(element, "click", () => {
        const store = breadcrumbNavigators.get(win);
        if (store && store.navigateTo) store.navigateTo([...crumbPath]);
      });
    }
    bindEvent(element, "contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const fullPath =
        crumbPath !== null
          ? os.fs.resolveUserPath([...crumbPath])
          : inst.isTrashView
            ? "/Trash"
            : os.fs.resolveUserPath([]);
      const store = breadcrumbNavigators.get(win);
      const openInNewTab = store ? store.openInNewTab : null;
      showDynamicContextMenu(event, (menu, item, hr) => {
        if (crumbPath !== null && openInNewTab) {
          menu.appendChild(
            item(
              "Open in New Tab",
              () => {
                openInNewTab([...crumbPath]);
              },
              "fa-external-link-alt",
            ),
          );
          menu.appendChild(hr());
        }
        menu.appendChild(
          item(
            "Copy Path",
            async () => {
              const copied = await copyExplorerText(fullPath);
              if (!copied) showExplorerToast("Copy failed", "error");
            },
            "fa-copy",
          ),
        );
        if (crumbPath !== null && crumbPath.length > 0) {
          const segmentName = crumbPath[crumbPath.length - 1];
          menu.appendChild(
            item(
              "Copy Segment Name",
              async () => {
                const copied = await copyExplorerText(segmentName);
                if (!copied) showExplorerToast("Copy failed", "error");
              },
              "fa-font",
            ),
          );
        }
        menu.appendChild(
          item(
            "Show Full Path",
            () => {
              const pathInput = $(`#${inst.winId}-path`, win);
              if (!pathInput || !pathInput.parentElement) return;
              const pathContainer = $(
                ".explorer-breadcrumbs",
                pathInput.parentElement,
              );
              if (!pathContainer) return;
              pathInput.value = fullPath;
              pathContainer.hidden = true;
              pathInput.hidden = false;
              pathInput.focus();
            },
            "fa-eye",
          ),
        );
      });
    });
    container.appendChild(element);
  });
}
