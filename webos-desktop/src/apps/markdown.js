import "../styles/markdown.css";
import { decodeDataURLContent } from "../fileDisplay.js";

import { $, createElement } from "../framework.js";
import { BaseApp, os, ServiceKeys } from "../framework.js";
import { showAboutDialog } from "../shared/aboutDialog.js";

const MENUBAR_HTML = `
  <div class="app-menubar">
    <div class="app-menubar-item" data-menu="file">
      <span>File</span>
      <div class="markdown-dropdown">
        <div class="md-dropdown-item" data-action="open">Open from YukiOS</div>
        <div class="md-dropdown-item" data-action="openFromComputer">Open from Computer</div>
        <div class="md-dropdown-separator"></div>
        <div class="md-dropdown-item" data-action="exit">Exit</div>
      </div>
    </div>
    <div class="app-menubar-item" data-menu="help">
      <span>Help</span>
      <div class="markdown-dropdown">
        <div class="md-dropdown-item" data-action="about">About Markdown Viewer</div>
      </div>
    </div>
  </div>`;

export class MarkdownApp extends BaseApp {
  constructor(services) {
    super(services);
    this.marked = null;
    this.cssLoaded = false;
    this.windowStates = new Map();
  }

  async loadMarked() {
    if (this.marked) return;

    try {
      const markedModule = await import("marked");
      this.marked = markedModule.marked;

      this.marked.setOptions({
        breaks: true,
        gfm: true,
        headerIds: true,
        mangle: false,
      });
    } catch (error) {
      console.error("Failed to load marked.js:", error);
      throw error;
    }
  }

  loadMarkdownCSS() {
    if (this.cssLoaded) return;

    const existingLink = $("link[data-markdown-css]");
    if (existingLink) {
      this.cssLoaded = true;
      return;
    }

    const link = createElement("link");
    link.rel = "stylesheet";
    link.href =
      "https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.8.1/github-markdown-dark.min.css";
    link.setAttribute("data-markdown-css", "true");
    document.head.appendChild(link);
    this.cssLoaded = true;
  }

  async renderContent(winId, content) {
    await this.loadMarked();
    this.loadMarkdownCSS();
    const decoded = decodeDataURLContent(content);
    const rendered = this.marked.parse(decoded);
    const el = $(`#${winId}-content`);
    if (el) el.innerHTML = rendered;
  }

  get explorerApp() {
    return os.app.getInstance(ServiceKeys.EXPLORER);
  }

  mountWindow(win, winId) {
    win.classList.add("markdown-window");
    win.innerHTML = `${MENUBAR_HTML}
      <div class="window-content markdown-container">
        <article class="markdown-body" id="${winId}-content"></article>
      </div>`;
    this.setupMenus(win, winId);
  }

  setupMenus(win, winId) {
    const menus = [...win.querySelectorAll(".app-menubar-item")];
    const closeAll = () => menus.forEach((m) => m.classList.remove("active"));
    menus.forEach((menu) => {
      menu.addEventListener("click", (e) => {
        e.stopPropagation();
        const wasActive = menu.classList.contains("active");
        closeAll();
        if (!wasActive) menu.classList.add("active");
      });
      menu.addEventListener("mouseenter", () => {
        if (menus.some((m) => m.classList.contains("active"))) {
          closeAll();
          menu.classList.add("active");
        }
      });
    });
    win.querySelectorAll(".md-dropdown-item[data-action]").forEach((item) => {
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        closeAll();
        this.handleAction(win, winId, item.dataset.action);
      });
    });
    const outside = (e) => {
      if (!document.contains(win)) {
        document.removeEventListener("click", outside);
      } else if (!win.contains(e.target)) {
        closeAll();
      }
    };
    document.addEventListener("click", outside);
  }

  handleAction(win, winId, action) {
    const actions = {
      open: () => this.openFromYukiOS(winId),
      openFromComputer: () => this.openFromComputer(winId),
      exit: () => os.window.close(win),
      about: () =>
        showAboutDialog({
          title: "Markdown Viewer",
          version: "1.0.0",
          description: "A simple Markdown viewer for YukiOS.",
          icon: "fab fa-markdown",
          iconType: "fontawesome",
        }),
    };
    actions[action]?.();
  }

  async loadIntoWindow(winId, fileName, content, filePath) {
    try {
      await this.renderContent(winId, content);
      this.windowStates.set(winId, { fileName, content, filePath });
      this.setWindowTitle(winId, fileName);
    } catch (e) {
      os.notify.send("Markdown renderer unavailable.", "", {
        icon: "fab fa-markdown",
      });
    }
  }

  openFromYukiOS(winId) {
    this.explorerApp.open(async (path, fileName) => {
      const filePath = [...path, fileName];
      const content = await os.fs.read(filePath);
      await this.loadIntoWindow(winId, fileName, content, filePath);
    }, this);
  }

  openFromComputer(winId) {
    const input = createElement("input");
    input.type = "file";
    input.accept = ".md,.markdown,.txt,text/markdown,text/plain";
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) =>
        this.loadIntoWindow(winId, file.name, ev.target.result, null);
      reader.readAsText(file);
    };
    input.click();
  }

  setWindowTitle(winId, title) {
    os.window.setTitle(winId, title);
  }

  async open(fileName = "README.md", content = "", filePath = null) {
    if (typeof fileName === "object") {
      const opts = fileName;
      const winId = opts.forceId || `markdown-${Date.now()}`;
      os.window.create(winId, "Markdown", "750px", "550px", {
        icon: "fab fa-markdown",
        iconColor: "#519aba",
      });
      const win = $(`#${winId}`);
      if (win) {
        this.mountWindow(win, winId);
      }
      this.windowStates.set(winId, {
        fileName: "Markdown",
        content: "",
        filePath: null,
      });
      return;
    }

    const winId = `markdown-${Date.now()}`;
    const win = os.window.create(winId, fileName, "750px", "550px", {
      icon: "fab fa-markdown",
      iconColor: "#519aba",
    });
    this.mountWindow(win, winId);

    try {
      await this.renderContent(winId, content);
      this.windowStates.set(winId, { fileName, content, filePath });
    } catch (e) {
      os.notify.send("Markdown renderer unavailable.", "", {
        icon: "fab fa-markdown",
      });
    }
  }

  getSnapshot(winId) {
    const state = this.windowStates.get(winId);
    return state ? { ...state } : null;
  }

  async restoreSnapshot(winId, snapshot) {
    if (!snapshot) return;
    this.windowStates.set(winId, { ...snapshot });
    this.setWindowTitle(winId, snapshot.fileName);
    if (snapshot.content) {
      try {
        await this.renderContent(winId, snapshot.content);
      } catch (e) {
        os.notify.send("Markdown renderer unavailable.", "", {
          icon: "fab fa-markdown",
        });
      }
    }
  }
}
