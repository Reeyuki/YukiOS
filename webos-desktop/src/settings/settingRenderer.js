import {
  CDN_MIRRORS,
  resolveIconUrl,
  resolveGhUrl,
  resolvePapirusUrl,
} from "../shared/assetResolver.js";
import { audioMixer } from "../audioMixer.js";
import { YUKIOS_VERSION } from "../apps/about.js";
import {
  getBasicThemes,
  getCustomThemes,
  getSpecialThemes,
} from "../shared/themeEngine.js";
import {
  StorageKeys,
  os,
  MODES,
  bindEvent,
  APP_MANIFESTS,
} from "../framework.js";
import {
  ANIMATION_OPTIONS,
  ANIMATION_PRESETS,
} from "../windowManager/animationCatalog.js";
import {
  renderSelectMenu,
  getSelectMenuValue,
  setSelectMenuValue,
} from "../shared/selectMenu.js";
import {
  CLOAK_PRESETS,
  PANIC_PRESETS,
  DEFAULT_DECOY,
} from "../stealth/tabCloak.js";
import {
  renderRangeSlider,
  getRangeSliderValue,
  setRangeSliderValue,
} from "../shared/rangeSlider.js";
import { renderAccountsSettings } from "./accountsPanel.js";
import { renderTilingSettings } from "./pane-tiling.js";
import { renderShortcutsSettings } from "./pane-shortcuts.js";
import { renderChromeOsSettings } from "../modes/chromeos/settings.js";
import { renderWin11Settings } from "../modes/win11/settings.js";
import {
  RESOLUTION_PRESETS,
  getViewportLabel,
} from "../resolution/resolutionManager.js";
import { WISP_SERVERS } from "../shared/wispConfig.js";
import { SETTINGS_GROUPS, QUICK_SETTINGS_ID } from "./settingsNav.js";
import { renderDisksPane } from "./pane-disks.js";
import { renderOfflinePane } from "./pane-offline.js";
import { renderRuffleSettings } from "./pane-ruffle.js";
import { renderGamingSettings } from "./pane-gaming.js";
import { PANE_DESCRIPTORS } from "./paneRegistry.js";
import { renderPaneHeader } from "./pane-header.js";
import { renderScreensaverTiles } from "../screensavers/screensaverSettings.js";
import {
  SCREENSAVER_WAIT_OPTIONS,
  getScreensaverWaitMinutes,
} from "../screensavers/win7Screensavers.js";
import {
  resolveHeaderStyleId,
  getHeaderStyle,
  getAvailableHeaderStyles,
  buildHeaderForStyle,
  buildControlsForStyle,
} from "../windowManager/headerStyles.js";
import {
  getIconPack,
  ICON_PACKS,
  SAMPLE_ICONS,
  getEffectiveIcon,
} from "../shared/iconPack.js";
import { CM_STYLES, getContextMenuStyle } from "../shared/contextMenuStyle.js";
import {
  PARTICLE_EFFECTS,
  getParticleEffect,
  getParticleOptions,
} from "../desktopEffects/particleEffects.js";
import {
  EXTERNAL_SERVICES,
  getBrowserInfo,
  getConnectionInfo,
  getGraphicsInfo,
  getOSInfo,
  getPackageLicenses,
} from "./systemInfo.js";

function escapeHtml(text) {
  if (text == null) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function settingStorageKey(key) {
  return Object.prototype.hasOwnProperty.call(StorageKeys, key)
    ? StorageKeys[key]
    : key;
}

function settingId(key) {
  return `setting-${String(key).replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function readSettingValue(s) {
  const stored = os.storage.get(settingStorageKey(s.key));
  return stored !== undefined ? stored : s.default;
}

function renderToggleSetting(s) {
  const id = settingId(s.key);
  const val = readSettingValue(s);
  const checked = val === true || val === "true" || val === 1 || val === "1";
  return `
    <div class="settings-row">
      <div class="settings-label-group">
        <span class="settings-label-title">${escapeHtml(s.label)}</span>
        ${s.desc ? `<span class="settings-label-desc">${escapeHtml(s.desc)}</span>` : ""}
      </div>
      <label class="settings-toggle">
        <input type="checkbox" id="${id}" ${checked ? "checked" : ""}/>
        <span class="settings-track"><span class="settings-thumb"></span></span>
      </label>
    </div>
  `;
}

function renderSelectSetting(s) {
  const id = settingId(s.key);
  const val =
    readSettingValue(s) ??
    (s.options && s.options[0] ? s.options[0].value : "");
  return renderSelectMenu(id, s.options, val);
}

function renderSliderSetting(s) {
  const id = settingId(s.key);
  const val = Number(readSettingValue(s)) || s.default || s.min || 0;
  return `
    <div class="settings-row">
      <div class="settings-label-group">
        <span class="settings-label-title">${escapeHtml(s.label)}</span>
        ${s.desc ? `<span class="settings-label-desc">${escapeHtml(s.desc)}</span>` : ""}
      </div>
      <div class="settings-range-group">
        ${renderRangeSlider(id, s.min, s.max, s.step, val)}
        <span id="${id}-val" class="settings-range-value">${val}</span>
      </div>
    </div>
  `;
}

function renderAnySetting(s) {
  if (s.type === "select") return renderSelectSetting(s);
  if (s.type === "slider") return renderSliderSetting(s);
  return renderToggleSetting(s);
}

function renderDeclarativeSettings(list) {
  return (
    `<div class="settings-card">` +
    list.map(renderAnySetting).join("") +
    `</div>`
  );
}

function renderDeclarativePane(d) {
  return `
    <div id="${d.id}" class="settings-category-pane">
      ${renderPaneHeader(d.id, escapeHtml(d.title), d.icon)}
      ${renderDeclarativeSettings(d.settings)}
    </div>
  `;
}

function applySetting(s, value) {
  if (s.apply) s.apply(value);
}

export function bindDeclarativeSettings(rootEl, list, ctx) {
  list.forEach((s) => {
    const id = settingId(s.key);
    const storageKey = settingStorageKey(s.key);
    const read = () => readSettingValue(s);
    const saveAndApply = (value) => {
      os.storage.set(storageKey, String(value));
      applySetting(s, value);
      if (ctx && ctx.showSaved) ctx.showSaved();
    };
    switch (s.type) {
      case "toggle": {
        const el = rootEl.querySelector(`#${id}`);
        if (!el) break;
        el.checked =
          read() === true ||
          read() === "true" ||
          read() === 1 ||
          read() === "1";
        bindEvent(el, "change", () => saveAndApply(el.checked));
        applySetting(s, read());
        break;
      }
      case "select": {
        setSelectMenuValue(id, read(), rootEl);
        rootEl
          .querySelector(`#${id}`)
          ?.addEventListener("change", () =>
            saveAndApply(getSelectMenuValue(id, rootEl)),
          );
        applySetting(s, read());
        break;
      }
      case "slider": {
        setRangeSliderValue(id, read(), rootEl);
        rootEl
          .querySelector(`#${id}`)
          ?.addEventListener("change", () =>
            saveAndApply(getRangeSliderValue(id, rootEl)),
          );
        applySetting(s, read());
        break;
      }
    }
  });
}

function sysinfoRow(label, value, monospace) {
  const valClass = monospace
    ? ' class="sysinfo-val sysinfo-mono"'
    : ' class="sysinfo-val"';
  return `<div class="sysinfo-row"><span class="sysinfo-lbl">${label}</span><span${valClass}>${value}</span></div>`;
}

function sysinfoSection(icon, title, rows) {
  return `
    <div class="settings-card">
      <div class="settings-card-header"><i class="${icon}"></i> ${title}</div>
      <div class="sysinfo-list">
        ${rows.join("")}
      </div>
    </div>`;
}

function renderParticleSettingsCard() {
  const active = getParticleEffect() || "none";
  const options = getParticleOptions();
  const effectOptions = [
    { value: "none", label: "None" },
    ...PARTICLE_EFFECTS.map((p) => ({ value: p.id, label: p.name })),
  ];

  return `
      <div class="settings-card" id="sc-particles">
        <div class="settings-card-header"><i class="fas fa-snowflake"></i> Desktop Particles</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Effect</span>
            <span class="settings-label-desc">Show animated particles over the desktop wallpaper</span>
          </div>
          ${renderSelectMenu("settingsParticleEffect", effectOptions, active)}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Density</span>
            <span class="settings-label-desc">Number of particles on screen</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsParticleDensity", 10, 200, 5, Math.round(options.density))}
            <span id="settingsParticleDensityValue" class="settings-range-value">${Math.round(options.density)}</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Speed</span>
            <span class="settings-label-desc">How fast particles move</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsParticleSpeed", 0.2, 3, 0.1, options.speed)}
            <span id="settingsParticleSpeedValue" class="settings-range-value">${options.speed}</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Size</span>
            <span class="settings-label-desc">Scale particle size</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsParticleSize", 0.5, 2, 0.1, options.size)}
            <span id="settingsParticleSizeValue" class="settings-range-value">${options.size}</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Frame Rate</span>
            <span class="settings-label-desc">Limit particle animation frame rate</span>
          </div>
          ${renderSelectMenu(
            "settingsParticleFps",
            [
              { value: "30", label: "30 FPS" },
              { value: "60", label: "60 FPS" },
            ],
            String(options.fps >= 60 ? 60 : 30),
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Resolution</span>
            <span class="settings-label-desc">Maximum render pixel ratio</span>
          </div>
          ${renderSelectMenu(
            "settingsParticleResolution",
            [
              { value: "0.5", label: "0.5x" },
              { value: "1", label: "1x" },
              { value: "1.5", label: "1.5x" },
              { value: "2", label: "2x" },
            ],
            String(options.resolution),
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Adaptive Quality</span>
            <span class="settings-label-desc">Automatically reduce quality to keep performance smooth</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsParticleAdaptive" ${options.adaptive ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>`;
}

function renderSystemInfo() {
  const browser = getBrowserInfo();
  const os = getOSInfo();
  const gfx = getGraphicsInfo();
  const conn = getConnectionInfo();
  const screen = window.screen || {};
  const lang = navigator.language || navigator.userLanguage || "Unknown";
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown";
  const mem =
    navigator.deviceMemory != null
      ? `${navigator.deviceMemory} GB`
      : "Unavailable";
  const cores = navigator.hardwareConcurrency
    ? `${navigator.hardwareConcurrency} logical`
    : "Unavailable";
  const touch = "ontouchstart" in window ? "Yes" : "No";
  const doNotTrack =
    navigator.doNotTrack ||
    navigator.msDoNotTrack ||
    window.doNotTrack ||
    "Unspecified";
  const online = navigator.onLine ? "Online" : "Offline";

  const hardwareRows = [
    sysinfoRow("CPU (Logical Cores)", cores),
    sysinfoRow("RAM", mem),
    sysinfoRow(
      "Screen Resolution",
      `${screen.width || "?"} × ${screen.height || "?"}`,
    ),
    sysinfoRow(
      "Available Screen",
      `${screen.availWidth || "?"} × ${screen.availHeight || "?"}`,
    ),
    sysinfoRow(
      "Color Depth",
      screen.colorDepth ? `${screen.colorDepth}-bit` : "Unknown",
    ),
    sysinfoRow(
      "Pixel Ratio",
      window.devicePixelRatio ? `${window.devicePixelRatio.toFixed(2)}x` : "1x",
    ),
    sysinfoRow("Touch Support", touch),
    sysinfoRow("Window Size", `${window.innerWidth} × ${window.innerHeight}`),
  ];

  const browserRows = [
    sysinfoRow("Browser", `${browser.name} ${browser.version}`),
    sysinfoRow("Engine", `${browser.engine} ${browser.engineVersion}`),
    sysinfoRow(
      "Language",
      `${lang}${navigator.languages ? ` (preferred: ${navigator.languages.join(", ")})` : ""}`,
    ),
    sysinfoRow("Cookies Enabled", navigator.cookieEnabled ? "Yes" : "No"),
    sysinfoRow("Do Not Track", doNotTrack),
    sysinfoRow("User Agent", browser.ua, true),
  ];

  const osRows = [
    sysinfoRow("Operating System", `${os.name} ${os.version}`.trim()),
    sysinfoRow("Platform", os.platform),
    sysinfoRow("Time Zone", tz),
  ];

  const networkRows = conn
    ? [
        sysinfoRow("Connection Type", conn.type.toUpperCase()),
        sysinfoRow("Downlink Speed", conn.downlink),
        sysinfoRow("Round-Trip Time", conn.rtt),
        sysinfoRow("Data Saver", conn.saveData),
        sysinfoRow("Status", online),
      ]
    : [
        sysinfoRow("Status", online),
        sysinfoRow("Network Info API", "Not available in this browser"),
      ];

  const gfxRows = [
    sysinfoRow("WebGL Vendor", gfx.vendor, true),
    sysinfoRow("WebGL Renderer", gfx.renderer, true),
  ];

  const html = `
    <div style="margin-top: 16px;">
      <div class="settings-card-header" style="border-bottom: none;"><i class="fas fa-info-circle"></i> System Diagnostics</div>
    </div>
    ${sysinfoSection("fas fa-microchip", "Hardware", hardwareRows)}
    ${sysinfoSection("fas fa-globe", "Browser", browserRows)}
    ${sysinfoSection("fas fa-desktop", "Operating System", osRows)}
    ${sysinfoSection("fas fa-wifi", "Network", networkRows)}
    ${sysinfoSection("fas fa-cube", "Graphics", gfxRows)}
  `;

  return html;
}

export function buildSettingsHTML(settings, wm) {
  const tilingActive = os.modes.isActive(MODES.TILING);
  const chromeOsActive = os.modes.isActive(MODES.CHROME_OS);
  const win11Active = os.modes.isActive(MODES.WIN11);
  const headerStyle = getHeaderStyle(resolveHeaderStyleId());
  const headerClass = headerStyle.headerClass
    ? ` ${headerStyle.headerClass}`
    : "";
  return `
  <div class="window-header${headerClass}">
    <span><i class="fas fa-cog settings-window-icon"></i>Settings</span>
    ${wm.getWindowControls()}
  </div>
  <div class="window-content" style="padding: 0; gap: 0;">
    <div class="yuki-settings-layout">
      <div class="yuki-settings-sidebar">
        <div class="yuki-settings-search">
          <input type="text" id="settingsSearch" placeholder="Find a setting...">
        </div>
        <ul class="yuki-settings-nav ${settings.sidebarCompact === false ? "flat" : ""}">
          ${renderNavList(tilingActive, chromeOsActive, settings.sidebarCompact !== false, win11Active)}
        </ul>
      </div>
        <div class="yuki-settings-content">
          ${renderQuickSettings(settings)}
          ${renderGeneralBehaviorSettings(settings)}
          ${renderSystemSettings(settings)}
          ${renderPrivacySettings(settings)}
          ${renderCloakSettings()}
          ${renderNotificationsSettings(settings)}
          ${renderDesktopSettings(settings)}
          ${renderShortcutsSettings()}
          ${renderAppearanceSettings(settings)}
          ${renderDisksPane()}
          ${tilingActive ? renderTilingSettings() : ""}
          ${chromeOsActive ? renderChromeOsSettings() : ""}
          ${win11Active ? renderWin11Settings() : ""}
          ${renderDataSettings()}
          ${renderAutostartSettings()}
          ${renderNetworkSettings(settings)}
          ${renderAudioSettings(settings)}
          ${renderRuffleSettings()}
          ${renderGamingSettings()}
          ${renderAccountsSettings()}
          ${renderAboutSettings()}
          <div id="default-applications" class="settings-category-pane"></div>
          ${renderOfflinePane()}
          ${PANE_DESCRIPTORS.map((d) => {
            if (d.settings) return renderDeclarativePane(d);
            return d.render ? d.render(settings) : "";
          }).join("")}
        </div>
    </div>
  `;
}

function navIconHtml(icon) {
  const eff = getEffectiveIcon(icon);
  if (typeof eff === "string" && eff.startsWith("papirus:")) {
    const src = resolvePapirusUrl(eff, 16);
    return `<img src="${src}" class="papirus-icon papirus-icon--16" alt="" style="width:16px;height:16px;object-fit:contain;flex-shrink:0;" />`;
  }
  return `<i class="${eff}"></i>`;
}

function renderNavEntry(item, groupKey) {
  const ds = item.target ? ` data-scroll="${item.target}"` : "";
  const dl = item.launch ? ` data-launch="${item.launch}"` : "";
  const dg = groupKey ? ` data-group="${groupKey}"` : "";
  const di = item.id ? ` data-id="${item.id}"` : "";
  const cls = groupKey
    ? "yuki-settings-nav-item"
    : "yuki-settings-nav-item yuki-settings-nav-solo";
  return `<li class="${cls}"${dg}${di} data-target="${item.pane}"${ds}${dl}>${navIconHtml(item.icon)}<span>${item.title}</span></li>`;
}

function renderNavGroup(group, groupKey, compact) {
  if (group.items.length === 1) {
    return renderNavEntry({
      ...group.items[0],
      title: group.title,
      icon: group.icon,
    });
  }
  const expanded = compact ? "" : "expanded";
  const entries = group.items
    .map((item) => renderNavEntry(item, groupKey))
    .join("");
  return `<li class="yuki-settings-nav-group ${expanded}" data-group="${groupKey}">${navIconHtml(group.icon)}<span>${group.title}</span><i class="fas fa-chevron-right yuki-nav-group-chevron"></i></li><ul class="yuki-settings-sublist" data-group="${groupKey}">${entries}</ul>`;
}

function modeNavGroup(key, title, icon, pane) {
  return { key, title, icon, items: [{ title, icon, pane }] };
}

function renderNavList(
  tilingActive,
  chromeOsActive,
  compact,
  win11Active = false,
) {
  const modeGroups = [
    tilingActive &&
      modeNavGroup("g-tiling", "Tiling", "fas fa-th-large", "pane-tiling"),
    chromeOsActive &&
      modeNavGroup("g-chromeos", "Chrome OS", "fab fa-chrome", "pane-chromeos"),
    win11Active &&
      modeNavGroup("g-win11", "Windows 11", "fab fa-windows", "pane-win11"),
  ].filter(Boolean);
  const quick = `<li class="active yuki-settings-quick" data-target="${QUICK_SETTINGS_ID}">${navIconHtml("fas fa-cog")}<span>Quick Settings</span></li>`;
  const groups = SETTINGS_GROUPS.map((group, gi) =>
    renderNavGroup(group, `g${gi}`, compact),
  );
  const modes = modeGroups.map((group) =>
    renderNavGroup(group, group.key, compact),
  );
  return quick + [...groups, ...modes].join("");
}

function renderIconPackChooser(currentPack, prefix = "quick") {
  const isPapirus = currentPack === ICON_PACKS.PAPIRUS;
  const papirusIcons = SAMPLE_ICONS.map(
    (s) =>
      `<img src="${resolvePapirusUrl(s.papirus, 22)}" class="papirus-icon papirus-icon--22" alt="" />`,
  ).join("");
  const faIcons = SAMPLE_ICONS.map(
    (s) => `<i class="${s.fa}" style="font-size:18px;"></i>`,
  ).join("");
  return `
    <div class="settings-card" id="sc-iconpack-${prefix}">
      <div class="settings-card-header"><i class="fas fa-icons"></i> Icon Pack</div>
      <div class="settings-row settings-row--stacked">
        <div class="settings-label-group">
          <span class="settings-label-title">Choose Icon Style</span>
          <span class="settings-label-desc">Papirus is the default colorful set. Click a style to preview and apply instantly.</span>
        </div>
        <div class="icon-pack-chooser settings-choice-grid" id="iconpack-${prefix}">
          <button class="icon-pack-option ${isPapirus ? "active" : ""}" data-icon-pack="papirus" data-pack-target="${prefix}" style="display:flex;flex-direction:column;align-items:center;padding:10px;border:1.5px solid ${isPapirus ? "var(--brand)" : "var(--glass-border)"};border-radius:8px;background:${isPapirus ? "color-mix(in srgb, var(--brand) 12%, transparent)" : "var(--glass)"};cursor:pointer;gap:6px;">
            <span class="icon-pack-label" style="font-weight:600;font-size:13px;"><svg style="width:1em;height:1em;margin-right:6px;vertical-align:middle;" viewBox="0 0 512 512" fill="currentColor"><path d="M512 256c0 .9 0 1.8 0 2.7c-.4 36.5-33.6 61.3-70.1 61.3H344c-26.5 0-48 21.5-48 48c0 3.4 .4 6.7 1 9.9c2.1 10.2 6.5 20 10.8 29.9c6.1 13.8 12.1 27.5 12.1 42c0 31.8-21.6 60.7-53.4 62c-3.5 .1-7 .2-10.6 .2C114.6 512 0 397.4 0 256S114.6 0 256 0S512 114.6 512 256zM128 288a32 32 0 1 0 -64 0 32 32 0 1 0 64 0zm0-96a32 32 0 1 0 0-64 32 32 0 1 0 0 64zM288 96a32 32 0 1 0 -64 0 32 32 0 1 0 64 0zm96 96a32 32 0 1 0 0-64 32 32 0 1 0 0 64z"></path></svg>Papirus</span>
            <div class="icon-pack-preview" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;padding:8px;background:var(--bg-secondary,rgba(0,0,0,0.15));border-radius:6px;margin:4px 0;min-height:38px;align-items:center;">${papirusIcons}</div>
            <span class="icon-pack-desc" style="font-size:11px;color:var(--text-secondary)">Colorful detailed</span>
          </button>
          <button class="icon-pack-option ${!isPapirus ? "active" : ""}" data-icon-pack="fontawesome" data-pack-target="${prefix}" style="display:flex;flex-direction:column;align-items:center;padding:10px;border:1.5px solid ${!isPapirus ? "var(--brand)" : "var(--glass-border)"};border-radius:8px;background:${!isPapirus ? "color-mix(in srgb, var(--brand) 12%, transparent)" : "var(--glass)"};cursor:pointer;gap:6px;">
            <span class="icon-pack-label" style="font-weight:600;font-size:13px;"><i class="fas fa-font" style="margin-right:6px;"></i>Font Awesome</span>
            <div class="icon-pack-preview" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:8px;background:var(--bg-secondary,rgba(0,0,0,0.15));border-radius:6px;margin:4px 0;min-height:38px;align-items:center;">${faIcons}</div>
            <span class="icon-pack-desc" style="font-size:11px;color:var(--text-secondary)">Monochrome vector</span>
          </button>
        </div>
      </div>
    </div>`;
}

function renderContextMenuChooser() {
  const current = getContextMenuStyle();
  const isWin11 = current === CM_STYLES.WIN11;
  const isYukios = !isWin11;
  const mock = (style) => `
      <div class="cm-preview" data-cmstyle="${style}">
        <div class="context-menu">
          <div><i class="fas fa-copy"></i><span>Copy</span></div>
          <div class="cm-focused"><i class="fas fa-paste"></i><span>Paste</span></div>
          <div><i class="fas fa-pen"></i><span>Rename</span></div>
          <hr>
          <div><i class="fas fa-share-nodes"></i><span>Share</span><span class="submenu-arrow"><i class="fas fa-chevron-right"></i></span></div>
        </div>
      </div>`;
  return `
    <div class="settings-card" id="sc-contextmenu">
      <div class="settings-card-header"><i class="fas fa-list-ul"></i> Context Menu</div>
      <div class="settings-row settings-row--stacked">
        <div class="settings-label-group">
          <span class="settings-label-title">Choose Context Menu Style</span>
          <span class="settings-label-desc">Preview each style live. Click a style to apply it across desktop menus.</span>
        </div>
        <div class="cm-style-chooser settings-choice-grid" id="cmstyle-appearance">
          <button class="cm-style-option ${isYukios ? "active" : ""}" data-cm-style="${CM_STYLES.YUKIOS}" style="display:flex;flex-direction:column;align-items:center;padding:10px;border:1.5px solid ${isYukios ? "var(--brand)" : "var(--glass-border)"};border-radius:8px;background:${isYukios ? "color-mix(in srgb, var(--brand) 12%, transparent)" : "var(--glass)"};cursor:pointer;gap:6px;">
            <span class="cm-style-label" style="font-weight:600;font-size:13px;"><i class="fas fa-desktop" style="margin-right:6px;"></i>YukiOS CM Style</span>
            ${mock(CM_STYLES.YUKIOS)}
            <span class="cm-style-desc" style="font-size:11px;color:var(--text-secondary)">Rounded glass menu</span>
          </button>
          <button class="cm-style-option ${isWin11 ? "active" : ""}" data-cm-style="${CM_STYLES.WIN11}" style="display:flex;flex-direction:column;align-items:center;padding:10px;border:1.5px solid ${isWin11 ? "var(--brand)" : "var(--glass-border)"};border-radius:8px;background:${isWin11 ? "color-mix(in srgb, var(--brand) 12%, transparent)" : "var(--glass)"};cursor:pointer;gap:6px;">
            <span class="cm-style-label" style="font-weight:600;font-size:13px;"><i class="fab fa-windows" style="margin-right:6px;"></i>Win 11 CM Style</span>
            ${mock(CM_STYLES.WIN11)}
            <span class="cm-style-desc" style="font-size:11px;color:var(--text-secondary)">Fluent acrylic menu</span>
          </button>
        </div>
      </div>
    </div>`;
}

export function renderQuickSettings(s) {
  const basicThemes = getBasicThemes();
  const pick = (v) => basicThemes.find((t) => t.value === v);
  const light = pick("light");
  const dark = pick("dark");
  const auto = pick("auto");
  const currentTheme = s.theme || "dark";
  const thumb = (theme, label) => {
    if (!theme) return "";
    const active = currentTheme === theme.value ? " active" : "";
    return `<button class="settings-btn quick-theme-thumb${active}" data-theme-val="${theme.value}" style="background:${theme.preview || "#8b5cf6"};color:${theme.textColor || "#fff"};">
      <span class="quick-theme-label">${label}</span>
    </button>`;
  };

  const ANIM_STEPS = 11;
  const ANIM_DEFAULT_IDX = 5;
  const ANIM_SLOW = 3.0;
  const ANIM_DEFAULT = 1.0;
  const ANIM_FAST = 0.05;
  const speedFromIdx = (idx) => {
    if (idx <= ANIM_DEFAULT_IDX)
      return ANIM_SLOW - (idx / ANIM_DEFAULT_IDX) * (ANIM_SLOW - ANIM_DEFAULT);
    return (
      ANIM_DEFAULT -
      ((idx - ANIM_DEFAULT_IDX) / (ANIM_STEPS - 1 - ANIM_DEFAULT_IDX)) *
        (ANIM_DEFAULT - ANIM_FAST)
    );
  };
  const idxFromSpeed = (speed) => {
    if (speed >= ANIM_DEFAULT)
      return Math.round(
        ((ANIM_SLOW - speed) / (ANIM_SLOW - ANIM_DEFAULT)) * ANIM_DEFAULT_IDX,
      );
    return (
      ANIM_DEFAULT_IDX +
      Math.round(
        ((ANIM_DEFAULT - speed) / (ANIM_DEFAULT - ANIM_FAST)) *
          (ANIM_STEPS - 1 - ANIM_DEFAULT_IDX),
      )
    );
  };
  const animIdxFromStored = () => {
    const v = os.storage.get(StorageKeys.windowAnimationSpeed);
    const namedToSpeed = { slow: 3.0, normal: 1.0, fast: 0.4, very_fast: 0.05 };
    const num = Number(v);
    const speed = !isNaN(num) ? num : (namedToSpeed[v] ?? 1.0);
    return Math.min(ANIM_STEPS - 1, Math.max(0, idxFromSpeed(speed)));
  };
  const animIndex = animIdxFromStored();

  const quickLinks = [
    { label: "Wallpaper", icon: "fas fa-images", launch: "wallpaperEngineApp" },
    {
      label: "Global Theme",
      icon: "fas fa-palette",
      pane: "pane-appearance",
      target: "sc-style",
    },
    { label: "Default Apps", icon: "fas fa-cubes", launch: "defaultApps" },
    { label: "Keyboard", icon: "fas fa-keyboard", pane: "pane-shortcuts" },
    {
      label: "Remote Desktop",
      icon: "fas fa-desktop",
      launch: "remoteHostApp",
    },
    { label: "Notifications", icon: "fas fa-bell", pane: "pane-notifications" },
    {
      label: "Tab Cloak & Panic",
      icon: "fas fa-user-secret",
      pane: "pane-cloak",
    },
    {
      label: "Window Management",
      icon: "fas fa-border-all",
      pane: "pane-desktop",
      target: "sc-layout",
    },
    {
      label: "Display & Monitor",
      icon: "fas fa-desktop",
      pane: "pane-appearance",
      target: "sc-display",
    },
    {
      label: "Screen Saver",
      icon: "fas fa-lock",
      pane: "pane-appearance",
      target: "sc-screensaver",
    },
  ];
  const linkHtml = quickLinks
    .map((l) => {
      const ds = l.target ? ` data-scroll="${l.target}"` : "";
      const dl = l.launch ? ` data-launch="${l.launch}"` : "";
      return `<button class="quick-link-btn" data-target="${l.pane}"${ds}${dl}><i class="${l.icon}"></i><span>${l.label}</span></button>`;
    })
    .join("");

  return `
    <div id="${QUICK_SETTINGS_ID}" class="settings-category-pane active">
      ${renderPaneHeader(QUICK_SETTINGS_ID, "Quick Settings")}

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-palette"></i> Theme</div>
        <div class="quick-theme-row">
          ${thumb(light, "Breeze")}
          ${thumb(dark, "Breeze Dark")}
          ${thumb(auto, "Automatic")}
        </div>
      </div>

      ${renderIconPackChooser(getIconPack(), "quick")}

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-gauge-high"></i> System Behavior &amp; Animation</div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Animation Speed</span>
            <span class="settings-label-desc">How fast windows animate</span>
          </div>
          <div class="quick-slider-wrap">
            <span class="quick-slider-end">Slow</span>
            <div class="quick-slider-track">
              ${renderRangeSlider("quickAnimationSpeed", 0, ANIM_STEPS - 1, 1, animIndex)}
              <span class="quick-slider-default">Default</span>
            </div>
            <span class="quick-slider-end">Very Fast</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Do Not Disturb</span>
            <span class="settings-label-desc">Silence all notifications</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsQuickDND" ${s.dnd ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Sound</span>
            <span class="settings-label-desc">Enable system and app audio</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsQuickSound" ${s.soundEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Physics Chaos</span>
            <span class="settings-label-desc">Drop every icon and window with gravity</span>
          </div>
          <button class="settings-btn" id="settingsQuickChaos"><i class="fas fa-burst"></i> Chaos</button>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-star"></i> Most Used Pages</div>
        <div class="quick-link-grid">
          ${linkHtml}
        </div>
      </div>

      <div class="quick-footer">
        <button class="settings-btn" id="settingsQuickReset"><i class="fas fa-rotate-left"></i> Reset</button>
      </div>
    </div>
  `;
}
export function renderGeneralBehaviorSettings(s) {
  return `
    <div id="pane-general" class="settings-category-pane">
      ${renderPaneHeader("pane-general", "General Behavior")}

      <div class="settings-card" id="sc-general">
        <div class="settings-card-header"><i class="fas fa-sliders-h"></i> General Behavior</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Weather</span>
            <span class="settings-label-desc">Show weather in the taskbar</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsWeather" ${s.weather ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Clippy</span>
            <span class="settings-label-desc">Show Clippy after boot</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsClippy" ${s.clippy ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Clipboard Manager</span>
            <span class="settings-label-desc">Enable system-wide clipboard history with tray icon</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsClipboardManager" ${s.clipboardManagerEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Cursor Launch Effect</span>
            <span class="settings-label-desc">Show a bouncing icon on cursor when launching apps</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsCursorEffect" ${s.cursorEffectEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Performance Mode</span>
            <span class="settings-label-desc">Automatic selects Potato on weaker devices. Potato uses static wallpaper, no blur or particles, and smaller game batches.</span>
          </div>
          <div class="settings-button-group">
            <button class="settings-btn ${s.performanceMode === "auto" ? "active" : ""}" data-performance-val="auto"><i class="fas fa-sliders-h"></i> Automatic</button>
            <button class="settings-btn ${s.performanceMode === "high" ? "active" : ""}" data-performance-val="high"><i class="fas fa-tachometer-alt"></i> Quality</button>
            <button class="settings-btn ${s.performanceMode === "balanced" ? "active" : ""}" data-performance-val="balanced"><i class="fas fa-balance-scale"></i> Balanced</button>
            <button class="settings-btn ${s.performanceMode === "potato" ? "active" : ""}" data-performance-val="potato"><i class="fas fa-seedling"></i> Potato</button>
            <button class="settings-btn ${s.performanceMode === "performance" ? "active" : ""}" data-performance-val="performance"><i class="fas fa-bolt"></i> Performance</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderSystemSettings(s) {
  return `
    <div id="pane-system" class="settings-category-pane">
      ${renderPaneHeader("pane-system", "System")}

      <div class="settings-card" id="sc-boot">
        <div class="settings-card-header"><i class="fas fa-power-off"></i> Boot &amp; Session</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Skip Boot Screen</span>
            <span class="settings-label-desc">Skip the boot animation on startup</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsDisableBootScreen" ${s.disableBootScreen ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Window Session Persistence</span>
            <span class="settings-label-desc">Remember and restore open windows on startup</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsWindowSessionPersistence" ${s.windowSessionPersistence ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>
    </div>
  `;
}

export function renderPrivacySettings(s) {
  return `
    <div id="pane-privacy" class="settings-category-pane">
      ${renderPaneHeader("pane-privacy", "Privacy &amp; Security")}

      <div class="settings-card" id="sc-privacy">
        <div class="settings-card-header"><i class="fas fa-shield-alt"></i> Privacy &amp; Analytics</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Achievements</span>
            <span class="settings-label-desc">Enable or disable achievement system</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsAchievements" ${!s.achievementsDisabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Analytics</span>
            <span class="settings-label-desc">Allow usage analytics</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsAnalytics" ${!s.analyticsDisabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Ads</span>
            <span class="settings-label-desc">Show sponsored content 🥺</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsAds" ${!s.adsDisabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Share Live Activity</span>
            <span class="settings-label-desc">Let others see what game you are playing</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsFriendsActivity" ${s.friendsLiveActivity !== false ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-lock"></i> Screen Locking</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Lock screen</span>
            <span class="settings-label-desc">Immediately lock your session</span>
          </div>
          <button class="settings-btn" id="settingsLockScreen"><i class="fas fa-lock"></i> Lock now</button>
        </div>
      </div>

    </div>
  `;
}

export function renderCloakSettings() {
  return `
    <div id="pane-cloak" class="settings-category-pane">
      ${renderPaneHeader("pane-cloak", "Tab Cloak &amp; Panic")}

      <div class="settings-card" id="sc-cloak">
        <div class="settings-card-header"><i class="fas fa-user-secret"></i> Tab Cloak &amp; Panic</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Tab Cloak</span>
            <span class="settings-label-desc">Disguise the tab title and icon</span>
          </div>
          ${renderSelectMenu(
            "settingsCloakPreset",
            Object.entries(CLOAK_PRESETS).map(([value, p]) => ({
              value,
              label: value === "none" ? "None" : p.label,
            })),
            (() => {
              try {
                return os.storage.get(StorageKeys.tabCloak) || "none";
              } catch {
                return "none";
              }
            })(),
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Open in about:blank</span>
            <span class="settings-label-desc">Reopen YukiOS in a blank tab behind a decoy page</span>
          </div>
          <button class="settings-btn" id="settingsAboutBlankNow"><i class="fas fa-external-link-alt"></i> Open now</button>
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Decoy URL</span>
            <span class="settings-label-desc">Page shown in this tab afterwards</span>
          </div>
          <input type="text" class="settings-input" id="settingsAboutBlankDecoy" placeholder="${DEFAULT_DECOY}" value="${(() => {
            try {
              return (os.storage.get(StorageKeys.tabCloakDecoy) || "").replace(
                /"/g,
                "&quot;",
              );
            } catch {
              return "";
            }
          })()}" spellcheck="false"/>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Prevent tab close</span>
            <span class="settings-label-desc">Ask before the tab can be closed</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsBeforeunload" ${(() => {
              try {
                return os.storage.get(StorageKeys.beforeunloadProtect) ===
                  "true"
                  ? "checked"
                  : "";
              } catch {
                return "";
              }
            })()}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Auto Cloak on Boot</span>
            <span class="settings-label-desc">Instantly open about:blank on load and redirect tab</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsAutoCloakOnBoot" ${(() => {
              try {
                return os.storage.get(StorageKeys.autoCloakOnBoot) === "true" ||
                  os.storage.get(StorageKeys.autoCloakOnBoot) === "1"
                  ? "checked"
                  : "";
              } catch {
                return "";
              }
            })()}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Panic key</span>
            <span class="settings-label-desc">Press to instantly leave YukiOS</span>
          </div>
          <button class="settings-btn" id="settingsPanicKey"><i class="fas fa-keyboard"></i> <span>${(() => {
            try {
              return os.storage.get(StorageKeys.panicKey) || "Not set";
            } catch {
              return "Not set";
            }
          })()}</span></button>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Panic destination</span>
            <span class="settings-label-desc">Where the panic key takes you</span>
          </div>
          ${renderSelectMenu(
            "settingsPanicPreset",
            Object.entries(PANIC_PRESETS).map(([value, p]) => ({
              value,
              label: p.label,
            })),
            "classroom",
          )}
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Custom panic URL</span>
            <span class="settings-label-desc">Used when destination is Custom…</span>
          </div>
          <input type="text" class="settings-input" id="settingsPanicUrl" placeholder="https://…" value="${(() => {
            try {
              return (os.storage.get(StorageKeys.panicUrl) || "").replace(
                /"/g,
                "&quot;",
              );
            } catch {
              return "";
            }
          })()}" spellcheck="false"/>
        </div>
      </div>

    </div>
  `;
}

export function renderNotificationsSettings(s) {
  return `
    <div id="pane-notifications" class="settings-category-pane">
      ${renderPaneHeader("pane-notifications", "Notifications")}

      <div class="settings-card" id="sc-notifications">
        <div class="settings-card-header"><i class="fas fa-bell"></i> Notifications</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Do Not Disturb</span>
            <span class="settings-label-desc">Silence all toast notifications</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsDND" ${s.dnd ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Enable Notifications</span>
            <span class="settings-label-desc">Allow applications to show notifications</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsNotificationsEnabled" ${s.notificationsEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Remove After Timeout</span>
            <span class="settings-label-desc">Automatically dismiss toast notifications after they expire</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsNotificationsRemoveTimeout" ${s.notificationsRemoveTimeout ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Pop Animation</span>
            <span class="settings-label-desc">Show sliding pop animation when notifications appear</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsNotificationsPopAnimation" ${s.notificationsPopAnimation ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Display Over Fullscreen</span>
            <span class="settings-label-desc">Show notifications over active fullscreen windows</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsNotificationsOverFullscreen" ${s.notificationsOverFullscreen ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Notification Duration</span>
            <span class="settings-label-desc">Time in seconds before a notification expires</span>
          </div>
          <div class="settings-range-group" style="display: flex; align-items: center; gap: 12px;">
            ${renderRangeSlider("settingsNotificationsDuration", 1, 30, 1, s.notificationsDuration)}
            <span class="settings-range-value" id="settingsNotificationsDurationVal" style="min-width: 24px; text-align: right; font-size: 0.9em; font-weight: 500;">${s.notificationsDuration}s</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Notification Position</span>
            <span class="settings-label-desc">Choose which corner notifications appear in</span>
          </div>
          ${renderSelectMenu(
            "settingsNotificationsPosition",
            [
              { value: "bottom-right", label: "Bottom Right (Default)" },
              { value: "bottom-left", label: "Bottom Left" },
              { value: "top-right", label: "Top Right" },
              { value: "top-left", label: "Top Left" },
            ],
            s.notificationsPosition,
          )}
        </div>
      </div>
    </div>
  `;
}
export function renderDesktopSettings(s) {
  return `
    <div id="pane-desktop" class="settings-category-pane">
      ${renderPaneHeader("pane-desktop", "Desktop")}

      <div class="settings-card" id="sc-layout">
        <div class="settings-card-header"><i class="fas fa-arrows-alt"></i> Layout &amp; Alignment</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Disable Desktop Stretch Scroll</span>
            <span class="settings-label-desc">Prevent desktop page from expanding when windows are dragged out</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsDisableDesktopStretchScroll" ${s.disableDesktopStretchScroll ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Show Workspaces</span>
            <span class="settings-label-desc">Show the workspaces area in the taskbar</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsShowWorkspace" ${s.showWorkspace ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Hide Desktop Icons</span>
            <span class="settings-label-desc">Hide all desktop icons for a cleaner look</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsHideDesktopIcons" ${s.hideDesktopIcons ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Taskbar Position</span>
            <span class="settings-label-desc">Dock the taskbar to an edge</span>
          </div>
          <div class="settings-button-group">
            <button class="settings-btn ${s.taskbarPosition === "bottom" ? "active" : ""}" data-taskbar-pos="bottom"><i class="fas fa-arrow-down"></i> Bottom</button>
            <button class="settings-btn ${s.taskbarPosition === "top" ? "active" : ""}" data-taskbar-pos="top"><i class="fas fa-arrow-up"></i> Top</button>
            <button class="settings-btn ${s.taskbarPosition === "left" ? "active" : ""}" data-taskbar-pos="left"><i class="fas fa-arrow-left"></i> Left</button>
            <button class="settings-btn ${s.taskbarPosition === "right" ? "active" : ""}" data-taskbar-pos="right"><i class="fas fa-arrow-right"></i> Right</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Taskbar Alignment</span>
            <span class="settings-label-desc">Choose alignment for taskbar icons</span>
          </div>
          <div class="settings-button-group">
            <button class="settings-btn ${s.taskbarAlignment === "left" ? "active" : ""}" data-alignment="left"><i class="fas fa-align-left"></i> Left</button>
            <button class="settings-btn ${s.taskbarAlignment === "center" ? "active" : ""}" data-alignment="center"><i class="fas fa-align-center"></i> Center</button>
            <button class="settings-btn ${s.taskbarAlignment === "right" ? "active" : ""}" data-alignment="right"><i class="fas fa-align-right"></i> Right</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Show Taskbar Labels</span>
            <span class="settings-label-desc">Display window titles next to taskbar icons</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsTaskbarShowLabels" ${s.taskbarShowLabels ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>

      <div class="settings-card" id="sc-icons">
        <div class="settings-card-header"><i class="fas fa-icons"></i> Icons &amp; Taskbar</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Desktop Icon Size</span>
            <span class="settings-label-desc">Adjust the size of desktop icons</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsDesktopIconSize", 32, 128, 8, s.desktopIconSize)}
            <span id="settingsDesktopIconSizeValue" class="settings-range-value">${s.desktopIconSize}px</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Taskbar Scale</span>
            <span class="settings-label-desc">Scale the size of the taskbar</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsTaskbarScale", 50, 200, 10, s.taskbarScale)}
            <span id="settingsTaskbarScaleValue" class="settings-range-value">${s.taskbarScale}%</span>
          </div>
        </div>
      </div>

      <div class="settings-card" id="sc-startmenu">
        <div class="settings-card-header"><i class="fas fa-bars"></i> Start Menu</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Start Menu Width</span>
            <span class="settings-label-desc">Adjust the width of the start menu</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsStartMenuWidth", 400, 1000, 10, s.startMenuWidth)}
            <span id="settingsStartMenuWidthValue" class="settings-range-value">${s.startMenuWidth}px</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Start Menu Height</span>
            <span class="settings-label-desc">Adjust the height of the start menu</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsStartMenuHeight", 300, 900, 10, s.startMenuHeight)}
            <span id="settingsStartMenuHeightValue" class="settings-range-value">${s.startMenuHeight}px</span>
          </div>
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Start Menu Categories</span>
            <span class="settings-label-desc">Toggle visibility of categories in the start menu sidebar</span>
          </div>
          <div style="margin-top: 10px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; width: 100%;">
            <div class="settings-grid-toggle"><span>Menu</span>
              <label class="settings-toggle"><input type="checkbox" class="settings-start-cat-toggle" data-cat="menu" ${s.startMenuCats.menu !== false ? "checked" : ""}/><span class="settings-track"><span class="settings-thumb"></span></span></label>
            </div>
            <div class="settings-grid-toggle"><span>Games</span>
              <label class="settings-toggle"><input type="checkbox" class="settings-start-cat-toggle" data-cat="games" ${s.startMenuCats.games !== false ? "checked" : ""}/><span class="settings-track"><span class="settings-thumb"></span></span></label>
            </div>
            <div class="settings-grid-toggle"><span>System</span>
              <label class="settings-toggle"><input type="checkbox" class="settings-start-cat-toggle" data-cat="system" ${s.startMenuCats.system !== false ? "checked" : ""}/><span class="settings-track"><span class="settings-thumb"></span></span></label>
            </div>
            <div class="settings-grid-toggle"><span>Favorites</span>
              <label class="settings-toggle"><input type="checkbox" class="settings-start-cat-toggle" data-cat="favorites" ${s.startMenuCats.favorites !== false ? "checked" : ""}/><span class="settings-track"><span class="settings-thumb"></span></span></label>
            </div>
            <div class="settings-grid-toggle"><span>Settings</span>
              <label class="settings-toggle"><input type="checkbox" class="settings-start-cat-toggle" data-cat="settingsApp" ${s.startMenuCats.settingsApp !== false ? "checked" : ""}/><span class="settings-track"><span class="settings-thumb"></span></span></label>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-card" id="sc-tray">
        <div class="settings-card-header"><i class="fas fa-window-minimize"></i> System Tray</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Enable Tray</span>
            <span class="settings-label-desc">Show system tray in the taskbar</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsTrayEnabled" ${s.trayEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Tray Apps</span>
            <span class="settings-label-desc">Toggle visibility of individual tray applications</span>
          </div>
          <div id="trayAppsList" style="margin-top: 10px; width: 100%;">
            <div style="padding: 12px; color: var(--text-muted); font-size: 13px; text-align: center;">No tray apps yet</div>
          </div>
        </div>
      </div>

      <div class="settings-card" id="sc-switcher">
        <div class="settings-card-header"><i class="fas fa-exchange-alt"></i> Window Switcher (Alt+Q)</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Switching Logic</span>
            <span class="settings-label-desc">Order mode for cycling through windows</span>
          </div>
          ${renderSelectMenu(
            "settingsWindowSwitcherMode",
            [
              { value: "mru", label: "Most Recently Used (MRU)" },
              { value: "stack", label: "Cycle / Stack Order" },
            ],
            s.windowSwitcherMode,
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">UI Display Mode</span>
            <span class="settings-label-desc">Visual representation while cycling</span>
          </div>
          ${renderSelectMenu(
            "settingsWindowSwitcherUI",
            [
              {
                value: "overlay",
                label: "App Switcher Overlay (shows previews)",
              },
              { value: "direct", label: "Fast Switching (no visual UI)" },
            ],
            s.windowSwitcherUI,
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Include Minimized Windows</span>
            <span class="settings-label-desc">Show minimized windows in the switcher</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsWindowSwitcherIncludeMinimized" ${s.windowSwitcherIncludeMinimized ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>

      <div class="settings-card" id="sc-dock">
        <div class="settings-card-header"><i class="fab fa-apple"></i> Dock</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Enable Mac Dock</span>
            <span class="settings-label-desc">Switch from taskbar to a macOS-style dock</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsDockEnabled" ${s.dockEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Position</span>
            <span class="settings-label-desc">Dock screen edge</span>
          </div>
          <div class="settings-button-group">
            <button class="settings-btn ${s.dockPosition === "bottom" ? "active" : ""}" data-dock-pos="bottom"><i class="fas fa-arrow-down"></i> Bottom</button>
            <button class="settings-btn ${s.dockPosition === "left" ? "active" : ""}" data-dock-pos="left"><i class="fas fa-arrow-left"></i> Left</button>
            <button class="settings-btn ${s.dockPosition === "right" ? "active" : ""}" data-dock-pos="right"><i class="fas fa-arrow-right"></i> Right</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Auto-Hide</span>
            <span class="settings-label-desc">Dock hides until you hover near the edge</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsDockAutoHide" ${s.dockAutoHide ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Magnification</span>
            <span class="settings-label-desc">Hover zoom effect on dock icons</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsDockMagnification" ${s.dockMagnification ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Magnification Amount</span>
            <span class="settings-label-desc">How much icons scale up on hover</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsDockMagnifyAmount", 0.1, 3.0, 0.1, s.dockMagnifyAmount)}
            <span id="settingsDockMagnifyAmountValue" class="settings-range-value">${s.dockMagnifyAmount}x</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Magnification Range</span>
            <span class="settings-label-desc">How many adjacent icons are affected</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsDockMagnifyRange", 1, 5, 1, s.dockMagnifyRange)}
            <span id="settingsDockMagnifyRangeValue" class="settings-range-value">${s.dockMagnifyRange}</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Icon Size</span>
            <span class="settings-label-desc">Base size of dock icons</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsDockIconSize", 28, 80, 4, s.dockIconSize)}
            <span id="settingsDockIconSizeValue" class="settings-range-value">${s.dockIconSize}px</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Dock Scale</span>
            <span class="settings-label-desc">Overall size of the dock bar</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsDockScale", 50, 200, 10, s.dockScale)}
            <span id="settingsDockScaleValue" class="settings-range-value">${s.dockScale}%</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Animation Speed</span>
            <span class="settings-label-desc">Hover and transition speed</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsDockAnimationSpeed", 0.05, 0.5, 0.05, s.dockAnimationSpeed)}
            <span id="settingsDockAnimationSpeedValue" class="settings-range-value">${s.dockAnimationSpeed}s</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Physics Chaos</span>
            <span class="settings-label-desc">Drops every icon and window with gravity (also works with alt + g)</span>
          </div>
          <button class="settings-btn" id="settingsPhysicsChaos">Physics Chaos</button>
        </div>
      </div>

    </div>
  `;
}
export function renderAppearanceSettings(s) {
  const basicThemes = getBasicThemes();
  const customThemes = getCustomThemes();

  const basicThemeButtons = basicThemes
    .map(
      (theme) => `
      <button class="settings-btn theme-preview-btn ${s.theme === theme.value ? "active" : ""}" data-theme-val="${theme.value}" style="height: 56px; background: ${theme.preview || "#8b5cf6"}; color: ${theme.textColor || "#fff"};">
        <span>${theme.label}</span>
      </button>
    `,
    )
    .join("");

  const customThemeButtons = customThemes
    .map(
      (theme) => `
      <button class="settings-btn theme-preview-btn ${s.theme === theme.value ? "active" : ""}" data-theme-val="${theme.value}" data-custom-theme="${theme.value}" style="height: 56px; background: ${theme.preview || "#8b5cf6"}; color: ${theme.textColor || "#fff"};">
        <span>${theme.label}</span>
      </button>
    `,
    )
    .join("");

  const specialThemes = getSpecialThemes();
  const featuredButtons = specialThemes
    .map(
      (theme) =>
        `<button class="settings-btn theme-preview-btn ${s.theme === theme.value ? "active" : ""}" data-featured-theme="${theme.value}" style="height:56px;background:${theme.preview};color:${theme.textColor || "#fff"};"><span>${theme.label}</span></button>`,
    )
    .join("");

  const viewportLabel = getViewportLabel();
  const resolutionOptions = RESOLUTION_PRESETS.map((p) => ({
    value: p.value,
    label: p.label,
  }));
  const animationPresetOptions = [
    { value: "custom", label: "Custom" },
    ...ANIMATION_PRESETS.map((preset) => ({
      value: preset.id,
      label: preset.label,
    })),
  ];
  const appAnimationOptions = APP_MANIFESTS.filter(
    (manifest) => manifest.serviceKey,
  ).map((manifest) => ({
    value: manifest.serviceKey,
    label: escapeHtml(manifest.title || manifest.serviceKey),
  }));
  const appAnimationKindOptions = (kind) => [
    { value: "default", label: "Default (global)" },
    ...(ANIMATION_OPTIONS[kind] || []),
  ];

  return `
    <div id="pane-appearance" class="settings-category-pane">
      ${renderPaneHeader("pane-appearance", "Appearance")}
      ${renderIconPackChooser(getIconPack(), "appearance")}
      ${renderContextMenuChooser()}

      <div class="settings-card" id="sc-sidebar">
        <div class="settings-card-header"><i class="fas fa-bars"></i> Sidebar</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Compact Sidebar</span>
            <span class="settings-label-desc">Collapse categories into a rail; turn off to show all sections at once</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsSidebarCompact" ${s.sidebarCompact ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>

      <div class="settings-card" id="sc-display">
        <div class="settings-card-header"><i class="fas fa-display"></i> Display</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Display Resolution</span>
            <span class="settings-label-desc">Scale desktop to simulate a different resolution. Actual: ${viewportLabel}</span>
          </div>
          ${renderSelectMenu("settingsResolution", resolutionOptions, s.virtualResolution || "native")}
        </div>
      </div>

      <div class="settings-card" id="sc-screensaver">
        <div class="settings-card-header">
          <i class="fas fa-lock"></i> Screen Saver
          <button class="settings-btn" id="settingsScreensaverPreviewNow" style="margin-left: auto;">
            <i class="fas fa-expand"></i> <span data-screensaver-preview-label>Preview fullscreen</span>
          </button>
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Lock Screen Screensaver</span>
            <span class="settings-label-desc">Shown when you go idle instead of signing out. Any input wakes it to the unlock screen and your windows stay open. The expand button on a preview shows that screensaver on your desktop background.</span>
          </div>
          <div class="win7-saver-grid" id="win7-saver-grid">
            ${renderScreensaverTiles()}
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Wait Time</span>
            <span class="settings-label-desc">How long to wait before the screensaver starts</span>
          </div>
          ${renderSelectMenu("settingsScreensaverWait", SCREENSAVER_WAIT_OPTIONS, String(getScreensaverWaitMinutes()))}
        </div>
      </div>

      <div id="sc-wallpaper" class="settings-card">
        <div class="settings-card-header">
          <i class="fas fa-images"></i> Wallpaper
          <button class="settings-btn" id="settingsOpenWallpaperEngine" style="margin-left: auto;">
            <i class="fas fa-external-link-alt"></i> Open in window
          </button>
          <button class="settings-btn" id="settingsUploadWallpaper"><i class="fas fa-upload"></i> Upload Wallpaper</button>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Cycle Wallpapers on Start</span>
            <span class="settings-label-desc">Automatically switch wallpapers on boot</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsCycleWallpaper" ${s.cycleWallpaper ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div id="wallpaper-engine-host" class="we-host"></div>
      </div>

      ${renderParticleSettingsCard()}

      <div class="settings-card" id="sc-style">
        <div class="settings-card-header"><i class="fas fa-palette"></i> Style &amp; Transparency</div>

        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Theme</span>
            <span class="settings-label-desc">Set the OS color scheme</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px;">
            ${basicThemeButtons}
          </div>
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Custom Themes</span>
            <span class="settings-label-desc">Your saved themes</span>
          </div>
          <div id="settingsCustomGrid" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px;">
            ${customThemeButtons}
            ${customThemes.length === 0 ? '<span style="grid-column: 1/-1; color: var(--text-secondary); font-size: 12px; text-align: center; padding: 8px;">No custom themes yet. Click "Create Theme" to make one</span>' : ""}
          </div>
          <div id="settingsCustomThemesList" style="margin-top:10px;"></div>
        </div>
        <div class="settings-row" id="settingsMyThemesActions" style="display:flex;gap:8px;margin-top:8px;">
          <button class="settings-btn" id="settingsCreateThemeBtn"><i class="fas fa-plus"></i> Create Theme</button>
          <button class="settings-btn" id="settingsImportThemeBtn"><i class="fas fa-file-import"></i> Import .yukiotheme</button>
          <input type="file" id="settingsImportThemeInput" accept=".yukiotheme,.json" style="display:none"/>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Custom Colors</span>
            <span class="settings-label-desc">Override theme colors manually</span>
          </div>
          <button class="settings-btn" id="settingsCustomColorsBtn">
            <i class="fas fa-palette"></i> Customize
          </button>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Save Custom Theme</span>
            <span class="settings-label-desc">Save current colors as a named theme</span>
          </div>
          <button class="settings-btn" id="settingsSaveThemeBtn">
            <i class="fas fa-save"></i> Save Theme
          </button>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">GUI Scale</span>
            <span class="settings-label-desc">Scale the entire interface</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsGuiScale", 50, 150, 5, s.guiScale)}
            <span id="settingsGuiScaleValue" class="settings-range-value">${s.guiScale}%</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Font Size</span>
            <span class="settings-label-desc">Adjust the base font size</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsFontSize", 75, 150, 5, s.fontSize)}
            <span id="settingsFontSizeValue" class="settings-range-value">${s.fontSize}%</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">UI Density</span>
            <span class="settings-label-desc">Adjust spacing throughout the interface</span>
          </div>
          <div class="settings-button-group">
            <button class="settings-btn ${s.uiDensity === "compact" ? "active" : ""}" data-ui-density="compact"><i class="fas fa-compress"></i> Compact</button>
            <button class="settings-btn ${s.uiDensity === "comfortable" ? "active" : ""}" data-ui-density="comfortable"><i class="fas fa-check"></i> Comfortable</button>
            <button class="settings-btn ${s.uiDensity === "spacious" ? "active" : ""}" data-ui-density="spacious"><i class="fas fa-expand"></i> Spacious</button>
          </div>
        </div>
      </div>
      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-star"></i> Featured Themes</div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group"><span class="settings-label-title">Featured</span><span class="settings-label-desc">Curated themes ready to apply in one click</span></div>
          <div id="settingsFeaturedGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;">${featuredButtons}</div>
        </div>
      </div>

      <div class="settings-card" id="sc-headers">
        <div class="settings-card-header"><i class="fas fa-window-maximize"></i> Window Headers</div>
        <div class="settings-row header-style-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Window Header Style</span>
            <span class="settings-label-desc">Click a preview to apply it instantly</span>
          </div>
          <div class="header-style-preview-grid">
            ${getAvailableHeaderStyles()
              .map(
                (style) => `
              <div class="header-style-preview ${s.headerStyle === style.id ? "active" : ""}" data-header-style="${style.id}">
                <div class="header-style-preview-frame">
                  ${buildHeaderForStyle(style.label, "", buildControlsForStyle(style.id), style.id)}
                </div>
                <span class="header-style-preview-name">${style.label}</span>
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="settings-card" id="sc-animations">
        <div class="settings-card-header"><i class="fas fa-wand-magic-sparkles"></i> Window Animations</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Animation Preset</span>
            <span class="settings-label-desc">Apply a preset to every window animation</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationPreset",
            animationPresetOptions,
            "custom",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Open Animation</span>
            <span class="settings-label-desc">Effect when a window opens or is restored</span>
          </div>
          ${renderSelectMenu(
            "settingsOpenAnimation",
            ANIMATION_OPTIONS.open,
            os.storage.get(StorageKeys.windowOpenAnimation) || "springPop",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Close Animation</span>
            <span class="settings-label-desc">Effect when a window is closed</span>
          </div>
          ${renderSelectMenu(
            "settingsCloseAnimation",
            ANIMATION_OPTIONS.close,
            os.storage.get(StorageKeys.windowCloseAnimation) ||
              "scaleDownCenter",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Minimize Animation</span>
            <span class="settings-label-desc">Effect when a window is minimized</span>
          </div>
          ${renderSelectMenu(
            "settingsMinimizeAnimation",
            ANIMATION_OPTIONS.minimize,
            os.storage.get(StorageKeys.windowMinimizeAnimation) ||
              "taskbarShrink",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Restore Animation</span>
            <span class="settings-label-desc">Effect when a window returns from the taskbar.</span>
          </div>
          ${renderSelectMenu(
            "settingsRestoreAnimation",
            ANIMATION_OPTIONS.restore,
            os.storage.get(StorageKeys.windowRestoreAnimation) || "fromTaskbar",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Animation Speed</span>
            <span class="settings-label-desc">Control how fast window animations play</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationSpeed",
            [
              { value: 3.0, label: "Slowest" },
              { value: 1.8, label: "Slow" },
              { value: 1.0, label: "Normal" },
              { value: 0.4, label: "Fast" },
              { value: 0.1, label: "Very Fast" },
            ],
            os.storage.get(StorageKeys.windowAnimationSpeed) || 1.0,
          )}
        </div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Preview</span>
            <span class="settings-label-desc">Play the current animations on a mock window</span>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:10px;">
            <div id="settingsAnimationPreviewWindow" style="width:220px;height:140px;border:1px solid var(--glass-border);border-radius:8px;background:var(--glass);overflow:hidden;display:flex;flex-direction:column;">
              <div style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--glass-border);background:var(--bg-secondary);">
                <span style="width:10px;height:10px;border-radius:50%;background:var(--error);display:block;"></span>
                <span style="width:10px;height:10px;border-radius:50%;background:var(--text-secondary);display:block;"></span>
                <span style="width:10px;height:10px;border-radius:50%;background:var(--brand);display:block;"></span>
                <span style="margin-left:6px;font-size:12px;color:var(--text-secondary);">Preview</span>
              </div>
              <div style="padding:12px;display:flex;flex-direction:column;gap:8px;">
                <div style="height:10px;width:100%;border-radius:5px;background:var(--glass-border);"></div>
                <div style="height:10px;width:75%;border-radius:5px;background:var(--glass-border);"></div>
                <div style="height:10px;width:55%;border-radius:5px;background:var(--glass-border);"></div>
              </div>
            </div>
            <div id="settingsAnimationPreviewTarget" style="width:140px;height:30px;border-radius:999px;border:1px solid var(--glass-border);background:var(--glass);display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--text-secondary);">Taskbar</div>
            <button class="settings-btn" id="settingsAnimationPreviewPlay"><i class="fas fa-play"></i> Play preview</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">App</span>
            <span class="settings-label-desc">Choose an app to override window animations</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationApp",
            appAnimationOptions,
            appAnimationOptions[0] ? appAnimationOptions[0].value : "",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">App Open Animation</span>
            <span class="settings-label-desc">Override the global open animation for the selected app</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationAppOpen",
            appAnimationKindOptions("open"),
            "default",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">App Close Animation</span>
            <span class="settings-label-desc">Override the global close animation for the selected app</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationAppClose",
            appAnimationKindOptions("close"),
            "default",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">App Minimize Animation</span>
            <span class="settings-label-desc">Override the global minimize animation for the selected app</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationAppMinimize",
            appAnimationKindOptions("minimize"),
            "default",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">App Restore Animation</span>
            <span class="settings-label-desc">Override the global restore animation for the selected app</span>
          </div>
          ${renderSelectMenu(
            "settingsAnimationAppRestore",
            appAnimationKindOptions("restore"),
            "default",
          )}
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Per-App Overrides</span>
            <span class="settings-label-desc">Save or clear animation overrides for the selected app</span>
          </div>
          <div class="settings-button-group">
            <button class="settings-btn" id="settingsAnimationAppSave"><i class="fas fa-save"></i> Save for app</button>
            <button class="settings-btn" id="settingsAnimationAppClear"><i class="fas fa-times"></i> Clear overrides</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Click Bubble Feedback</span>
            <span class="settings-label-desc">Show ripple effect under cursor on click.</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsClickBubble" ${os.storage.get(StorageKeys.clickBubbleFeedback) === "true" ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Wobbly Windows</span>
            <span class="settings-label-desc">Enable wobble effect when dragging windows.</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsWobblyWindows" ${os.storage.get(StorageKeys.wobblyWindows) === "true" ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-wobble-subsection" style="display: ${os.storage.get(StorageKeys.wobblyWindows) === "true" ? "block" : "none"}; padding-left: 16px; margin-top: 12px; border-left: 2px solid var(--glass-border);">
          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label-title">Spring Stiffness</span>
              <span class="settings-label-desc">Controls how stiff the spring is (higher = stiffer).</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsWobbleSpringK", 50, 300, 1, s.wobbleSpringK, !s.wobblyWindows)}
              <span id="settingsWobbleSpringKValue" class="settings-range-value">${s.wobbleSpringK}</span>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label-title">Damping</span>
              <span class="settings-label-desc">Controls how quickly the wobble settles (higher = less wobble).</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsWobbleDamping", 1, 50, 1, s.wobbleDamping, !s.wobblyWindows)}
              <span id="settingsWobbleDampingValue" class="settings-range-value">${s.wobbleDamping}</span>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label-title">Mass</span>
              <span class="settings-label-desc">Controls the weight of the window (higher = heavier).</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsWobbleMass", 0.1, 5, 0.1, s.wobbleMass, !s.wobblyWindows)}
              <span id="settingsWobbleMassValue" class="settings-range-value">${s.wobbleMass}</span>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label-title">Drag Lag</span>
              <span class="settings-label-desc">Controls how much the window lags behind cursor when dragging.</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsWobbleDragLag", 0.1, 1, 0.05, s.wobbleDragLag, !s.wobblyWindows)}
              <span id="settingsWobbleDragLagValue" class="settings-range-value">${s.wobbleDragLag}</span>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label-title">Coupling Stiffness</span>
              <span class="settings-label-desc">Controls how adjacent points affect each other (higher = more connected).</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsWobbleCoupleK", 10, 200, 1, s.wobbleCoupleK, !s.wobblyWindows)}
              <span id="settingsWobbleCoupleKValue" class="settings-range-value">${s.wobbleCoupleK}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-card" id="sc-cursor">
        <div class="settings-card-header"><i class="fas fa-mouse-pointer"></i> Custom Cursor</div>
        <div class="settings-row settings-row--stacked">
          <div class="settings-label-group">
            <span class="settings-label-title">Custom Cursor</span>
            <span class="settings-label-desc">Upload a PNG/JPG/GIF/WEBP cursor image for the OS</span>
          </div>
          <div class="settings-button-group" style="margin-top: 10px;">
            <button class="settings-btn" id="settingsCursorUploadBtn"><i class="fas fa-upload"></i> Upload</button>
            <button class="settings-btn settings-btn-warning" id="settingsCursorClearBtn" ${s.cursorDataUrl ? "" : "disabled"}>
              <i class="fas fa-times"></i> Clear
            </button>
            <span id="settingsCursorStatus" class="settings-status-text">
              ${s.cursorDataUrl ? "Custom cursor enabled" : "Default cursor"}
            </span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Cursor Size</span>
            <span class="settings-label-desc">Scale the uploaded cursor image</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsCursorSize", 16, 128, 1, s.cursorSize, !s.cursorDataUrl)}
            <span id="settingsCursorSizeValue" class="settings-range-value">${s.cursorSize}px</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Miku Cursor</span>
            <span class="settings-label-desc">Use the Hatsune Miku cursor instead of the default</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsMikuCursor" ${s.mikuCursor !== false ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Miku Cursor Animation</span>
            <span class="settings-label-desc">Animate the Miku cursor while idle and moving. Potato and performance modes always show a static frame.</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsMikuCursorAnimation" ${s.mikuCursorAnimation !== false ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>


      <div class="settings-card" id="sc-transparency">
        <div class="settings-card-header"><i class="fas fa-layer-group"></i> Transparency</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Window Transparency</span>
            <span class="settings-label-desc">Adjust window opacity</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsWindowTransparency", 20, 100, 1, Math.round(s.windowTransparency * 100))}
            <span id="settingsWindowTransparencyValue" class="settings-range-value">${Math.round(s.windowTransparency * 100)}%</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Transparent UI</span>
            <span class="settings-label-desc">Enable glassmorphism across surfaces</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsTransparentUI" ${s.transparentUI ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-subsection">
          <div class="settings-subsection-title">Transparent surfaces</div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Taskbar</span>
            </div>
            <label class="settings-toggle">
              <input type="checkbox" id="settingsTpTaskbar" ${s.transparencyParts.taskbar ? "checked" : ""}/>
              <span class="settings-track"><span class="settings-thumb"></span></span>
            </label>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Window Header</span>
            </div>
            <label class="settings-toggle">
              <input type="checkbox" id="settingsTpWindowHeader" ${s.transparencyParts.windowHeader ? "checked" : ""}/>
              <span class="settings-track"><span class="settings-thumb"></span></span>
            </label>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Window Body</span>
            </div>
            <label class="settings-toggle">
              <input type="checkbox" id="settingsTpWindowBody" ${s.transparencyParts.windowBody ? "checked" : ""}/>
              <span class="settings-track"><span class="settings-thumb"></span></span>
            </label>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Start Menu</span>
            </div>
            <label class="settings-toggle">
              <input type="checkbox" id="settingsTpStartMenu" ${s.transparencyParts.startMenu ? "checked" : ""}/>
              <span class="settings-track"><span class="settings-thumb"></span></span>
            </label>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Context Menus</span>
            </div>
            <label class="settings-toggle">
              <input type="checkbox" id="settingsTpContextMenus" ${s.transparencyParts.contextMenus ? "checked" : ""}/>
              <span class="settings-track"><span class="settings-thumb"></span></span>
            </label>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Tray Panels</span>
              <span class="settings-label-desc">Audio mixer, network, clipboard popups</span>
            </div>
            <label class="settings-toggle">
              <input type="checkbox" id="settingsTpTray" ${s.transparencyParts.tray ? "checked" : ""}/>
              <span class="settings-track"><span class="settings-thumb"></span></span>
            </label>
          </div>
        </div>
        <div class="settings-subsection">
          <div class="settings-subsection-title">Surface Blur</div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Window</span>
              <span class="settings-label-desc">Window body &amp; header blur</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsBlurWindow", 0, 60, 1, s.transparencyBlur.window)}
              <span id="settingsBlurWindowValue" class="settings-range-value">${s.transparencyBlur.window}px</span>
            </div>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Taskbar</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsBlurTaskbar", 0, 60, 1, s.transparencyBlur.taskbar)}
              <span id="settingsBlurTaskbarValue" class="settings-range-value">${s.transparencyBlur.taskbar}px</span>
            </div>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Start Menu</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsBlurStartMenu", 0, 60, 1, s.transparencyBlur.startMenu)}
              <span id="settingsBlurStartMenuValue" class="settings-range-value">${s.transparencyBlur.startMenu}px</span>
            </div>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Context Menus</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsBlurContext", 0, 60, 1, s.transparencyBlur.context)}
              <span id="settingsBlurContextValue" class="settings-range-value">${s.transparencyBlur.context}px</span>
            </div>
          </div>
          <div class="settings-row settings-row--inset">
            <div class="settings-label-group">
              <span class="settings-label-title">Tray Panels</span>
            </div>
            <div class="settings-range-group">
              ${renderRangeSlider("settingsBlurTray", 0, 60, 1, s.transparencyBlur.tray)}
              <span id="settingsBlurTrayValue" class="settings-range-value">${s.transparencyBlur.tray}px</span>
            </div>
          </div>
        </div>
      </div>
    </div>

  `;
}
export function renderAutostartSettings() {
  return `
    <div id="pane-autostart" class="settings-category-pane">
      ${renderPaneHeader("pane-autostart", "Autostart")}
      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-power-off"></i> Launch on Startup</div>
        <p class="autostart-intro">Choose which system apps open automatically when YukiOS starts.</p>
        <div class="autostart-toolbar">
          <div class="autostart-search-wrap">
            <i class="fas fa-magnifying-glass"></i>
            <input type="text" id="autostart-search" class="settings-input" placeholder="Filter apps…">
          </div>
        </div>
        <div id="autostart-list" class="autostart-list"></div>
      </div>
    </div>
  `;
}
export function renderDataSettings() {
  return `
    <div id="pane-data" class="settings-category-pane">
      ${renderPaneHeader("pane-data", "Data &amp; Storage")}

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-copy"></i> Import / Export</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Export Data</span>
            <span class="settings-label-desc">Backup your system settings, files, and configuration</span>
          </div>
          <button class="settings-btn" id="btnExportData"><i class="fas fa-file-export"></i> Export</button>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Import Data</span>
            <span class="settings-label-desc">Restore a previously saved system backup</span>
          </div>
          <button class="settings-btn" id="btnImportData"><i class="fas fa-file-import"></i> Import</button>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-download"></i> Save YukiOS</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Download Page</span>
            <span class="settings-label-desc">Save a local copy of YukiOS</span>
          </div>
          <button class="settings-btn" id="settingsDownloadPageBtn"><i class="fas fa-download"></i> Download</button>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-undo-alt"></i> Revert Options</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Reset Toggles</span>
            <span class="settings-label-desc">Revert all OS switches back to default</span>
          </div>
          <button class="settings-btn settings-btn-warning" id="btnResetToggles"><i class="fas fa-sliders-h"></i> Reset</button>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Reset to Saved</span>
            <span class="settings-label-desc">Revert any unsaved changes to stored configuration</span>
          </div>
          <button class="settings-btn" id="btnResetSaved"><i class="fas fa-undo"></i> Revert</button>
        </div>
      </div>

      <div class="settings-card" style="margin-top: 16px; border-color: var(--error-border);">
        <div class="settings-card-header" style="color: var(--error);"><i class="fas fa-exclamation-triangle"></i> Danger Zone</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title" style="color: var(--error);">Delete All Data</span>
            <span class="settings-label-desc">Permanently wipe all games, files, and OS settings</span>
          </div>
          <button class="settings-btn danger" style="background: var(--error); color: var(--text-on-brand); border: none;" id="btnDeleteAllData">
            <i class="fas fa-trash"></i> Wipe
          </button>
        </div>
      </div>
    </div>
  `;
}
export function renderNetworkSettings(s) {
  const wispServers = WISP_SERVERS;
  const currentWisp = s.wispServer || wispServers[0].url;
  const isCustomWisp = !wispServers.some((w) => w.url === currentWisp);

  return `
    <div id="pane-network" class="settings-category-pane">
      ${renderPaneHeader("pane-network", "Network")}
      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-server"></i> Content Delivery Network</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">CDN Mirror</span>
            <span class="settings-label-desc">Choose a mirror for fetching game assets</span>
          </div>
          ${renderSelectMenu(
            "settingsCdnMirror",
            CDN_MIRRORS.map((m) => ({ value: m.id, label: m.name })),
            s.cdnMirror,
          )}
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-shield-alt"></i> WISP Server</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">WISP Server</span>
            <span class="settings-label-desc">Choose a WISP proxy server for Scramjet</span>
          </div>
          ${renderSelectMenu(
            "settingsWispServer",
            [
              ...wispServers.map((w) => ({ value: w.url, label: w.name })),
              { value: "custom", label: "Custom..." },
            ],
            currentWisp,
          )}
        </div>
        <div class="settings-row ${isCustomWisp ? "" : "hidden"}" id="settingsCustomWispRow">
          <div class="settings-label-group">
            <span class="settings-label-title">Custom WISP URL</span>
            <span class="settings-label-desc">Enter your own WISP server URL</span>
          </div>
          <input type="text" id="settingsCustomWispUrl" class="settings-input" value="${isCustomWisp ? currentWisp : ""}" placeholder="wss://your-wisp-server.com/" style="width: 300px; padding: 8px; border: 1px solid var(--glass-border); border-radius: 6px; background: var(--bg-secondary); color: var(--text-primary); font-size: 13px;" />
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-exchange-alt"></i> Transport Protocol</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Transport Protocol</span>
            <span class="settings-label-desc">Choose the proxy transport for Scramjet browser</span>
          </div>
          <div class="transport-pills" id="settingsBrowserTransport">
            ${renderTransportPills(s.browserTransport || "epoxy", "settingsTransport")}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderTransportPills(current, name) {
  const types = {
    epoxy: { name: "Epoxy (Wisp)", desc: "Default WebSocket-based transport" },
    libcurl: {
      name: "libcurl (Wisp)",
      desc: "Alternative WebSocket-based transport",
    },
    bare: { name: "Bare Server", desc: "HTTP-based proxy transport" },
  };
  return Object.entries(types)
    .map(function (entry) {
      var key = entry[0],
        t = entry[1];
      return (
        '<span class="settings-option-pill' +
        (key === current ? " active" : "") +
        '" data-transport="' +
        key +
        '" data-tooltip="' +
        t.desc +
        '">' +
        t.name +
        "</span>"
      );
    })
    .join("");
}
export function renderAudioSettings(s) {
  const vol = Math.round(
    (s.soundEnabled ? s.masterVolume : audioMixer().masterVolume) * 100,
  );
  const sysVol = Math.round(
    (s.systemAudioEnabled ? s.systemVolume : audioMixer().systemVolume) * 100,
  );
  return `
    <div id="pane-audio" class="settings-category-pane">
      ${renderPaneHeader("pane-audio", "Audio")}

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-volume-up"></i> Volume Control</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Sound</span>
            <span class="settings-label-desc">Enable or mute all OS audio</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsSoundEnabled" ${s.soundEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Master Volume</span>
            <span class="settings-label-desc">Global volume level for all apps</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsMasterVolume", 0, 100, 1, vol, !s.soundEnabled)}
            <span id="settingsMasterVolumeValue" class="settings-range-value">${vol}%</span>
          </div>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-bell"></i> System Sounds</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">System Audio</span>
            <span class="settings-label-desc">Enable login, logout, error, and warning sounds</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsSystemAudioEnabled" ${s.systemAudioEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">System Volume</span>
            <span class="settings-label-desc">Volume for system sounds only</span>
          </div>
          <div class="settings-range-group">
            ${renderRangeSlider("settingsSystemVolume", 0, 100, 1, sysVol, !s.systemAudioEnabled)}
            <span id="settingsSystemVolumeValue" class="settings-range-value">${sysVol}%</span>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">Windows Sounds</span>
            <span class="settings-label-desc">Play Windows 11 startup, menu, and navigation sounds in desktop modes</span>
          </div>
          <label class="settings-toggle">
            <input type="checkbox" id="settingsWindowsSfxEnabled" ${s.windowsSfxEnabled ? "checked" : ""}/>
            <span class="settings-track"><span class="settings-thumb"></span></span>
          </label>
        </div>
      </div>
    </div>
  `;
}

export function renderCreditsSettings() {
  const licenses = getPackageLicenses();
  const items = licenses
    .map((p) => {
      const tag = p.repo ? "a" : "div";
      const attrs = p.repo
        ? `href="${p.repo}" target="_blank" rel="noopener noreferrer"`
        : "";
      return `
        <${tag} class="settings-license-item" ${attrs}>
          <i class="fas fa-cube settings-license-icon"></i>
          <span class="settings-license-name">${p.name}</span>
          <span class="settings-license-version">${p.version}</span>
          <span class="settings-license-badge" title="${p.license}">${p.license}</span>
        </${tag}>
      `;
    })
    .join("");
  const externalItems = EXTERNAL_SERVICES.map((s) => {
    return `
        <a class="settings-service-card" href="${s.url}" target="_blank" rel="noopener noreferrer">
          ${s.icon ? `<img class="settings-service-icon" src="${resolveIconUrl(s.icon)}" alt="" loading="lazy" onerror="this.style.display='none'" />` : `<i class="fas fa-cube settings-service-icon-fallback"></i>`}
          <span class="settings-service-name">${s.name}</span>
          <span class="settings-service-detail">${s.detail}</span>
          <span class="settings-service-credit" title="${s.contact ? `${s.credit} ${s.contact}` : s.credit}">${s.credit}</span>
        </a>
      `;
  }).join("");

  return `
    <div class="settings-card settings-licenses-card">
      <div class="settings-card-header"><i class="fas fa-scale-balanced"></i> Credits</div>
      <div class="settings-credits-author">
        <img class="settings-credits-avatar" src="${resolveIconUrl("static/icons/reeyuki.webp")}" alt="Reeyuki" loading="lazy" onerror="this.style.display='none'" />
        <div class="settings-credits-author-info">
          <span class="settings-credits-author-name"><i class="fas fa-heart"></i> Made by Reeyuki</span>
          <span class="settings-credits-author-sub">Creator of YukiOS</span>
        </div>
        <div class="settings-credits-author-links">
          <a class="settings-credits-author-link" href="https://github.com/reeyuki" target="_blank" rel="noopener noreferrer"><i class="fab fa-github"></i> GitHub</a>
          <a class="settings-credits-author-link" href="https://reeyuki.neocities.org" target="_blank" rel="noopener noreferrer"><i class="fas fa-globe"></i> Website</a>
        </div>
      </div>
      <div class="settings-credits-license">YukiOS is MIT Licensed</div>
      <div class="settings-card-header"><i class="fas fa-plug"></i> External Services</div>
      <div class="settings-services-grid">${externalItems}</div>
      <div class="settings-card-header"><i class="fas fa-box-open"></i> Libraries Used</div>
      <div class="settings-licenses">${items}</div>
    </div>
  `;
}

export function renderAboutSettings() {
  return `
    <div id="pane-about" class="settings-category-pane">
      ${renderPaneHeader("pane-about", "About")}

      <div class="settings-card">
        <div class="settings-card-header"><i class="fas fa-info-circle"></i> OS Information</div>
        <div class="settings-row" style="flex-direction: column; align-items: flex-start; gap: 12px; padding: 20px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            <img src="${resolveIconUrl("static/icons/logo.png")}" style="width: 48px; height: 48px; object-fit: contain;" onerror="this.src='favicon.ico'"/>
            <div>
              <h2 style="margin:0;font-size:1.3em;font-weight:600;display:flex;align-items:center;gap:8px;color:var(--text-primary);">YukiOS <span style="font-size:0.65em;background:var(--brand-dim);color:var(--brand);padding:2px 8px;border-radius:4px;font-weight:500;">${YUKIOS_VERSION}</span></h2>
              <p style="margin:4px 0 0 0;color:var(--text-secondary);font-size:0.8em;">Desktop, in your browser</p>
            </div>
          </div>
          <p style="margin:0;color:var(--text-primary);font-size:0.9em;line-height:1.5;opacity:0.75;">
            A full desktop OS in your browser with emulators, tools, PWA support, virtual filesystem, and 3000+ games included.
          </p>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="color:var(--text-muted);font-size:0.78em;font-weight:500;">Build</span>
            <a href="https://github.com/Reeyuki/yukios/commit/${__GIT_COMMIT__}" target="_blank" rel="noopener noreferrer" style="font-family:monospace;font-size:0.78em;color:var(--text-secondary);text-decoration:none;background:var(--glass);padding:2px 8px;border-radius:4px;border:1px solid var(--glass-border);transition:color 0.15s,background 0.15s,border-color 0.15s;" onmouseover="this.style.color='var(--brand-hover)';this.style.background='var(--brand-dim)';this.style.borderColor='var(--brand)'" onmouseout="this.style.color='var(--text-secondary)';this.style.background='var(--glass)';this.style.borderColor='var(--glass-border)'">${__GIT_COMMIT__}</a>
          </div>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-header"><i class="fab fa-discord"></i> Community</div>
        <div class="settings-row">
          <div class="settings-label-group">
            <span class="settings-label-title">YukiCord</span>
            <span class="settings-label-desc">Join our Discord server</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            <input readonly value="https://discord.gg/2Z8Gvtqt7" class="settings-input" style="width:210px;padding:7px 10px;font-family:monospace;font-size:13px;user-select:all;cursor:text;" onclick="this.select()" title="Click to select invite" />
            <a href="https://discord.gg/2Z8Gvtqt7" target="_blank" rel="noopener noreferrer" class="settings-discord-link">
              <button class="settings-btn settings-btn-discord"><i class="fab fa-discord"></i> Join</button>
            </a>
          </div>
        </div>
      </div>

      ${renderCreditsSettings()}

      ${renderSystemInfo()}
    </div>
  `;
}
