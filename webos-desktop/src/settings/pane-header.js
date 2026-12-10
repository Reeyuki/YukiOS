const PANE_META = {
  "pane-quick": {
    icon: "fas fa-bolt",
    blurb: "The switches you reach for most, gathered on one page.",
  },
  "pane-general": {
    icon: "fas fa-sliders-h",
    blurb: "Small touches that shape how YukiOS behaves every day.",
  },
  "pane-system": {
    icon: "fas fa-right-to-bracket",
    blurb: "Control how YukiOS boots and restores your windows.",
  },
  "pane-privacy": {
    icon: "fas fa-user-shield",
    blurb: "Decide what gets collected and what stays on your device.",
  },
  "pane-cloak": {
    icon: "fas fa-user-secret",
    blurb: "Disguise this tab and set up a panic escape.",
  },
  "pane-notifications": {
    icon: "fas fa-bell",
    blurb: "Choose which alerts reach you and how they appear.",
  },
  "pane-desktop": {
    icon: "fas fa-desktop",
    blurb: "Arrange the taskbar, dock, icons and start menu your way.",
  },
  "pane-appearance": {
    icon: "fas fa-paint-brush",
    blurb: "Themes, wallpapers, fonts and motion that give YukiOS its look.",
  },
  "pane-autostart": {
    icon: "fas fa-power-off",
    blurb: "Pick the apps that open when your session begins.",
  },
  "pane-data": {
    icon: "fas fa-database",
    blurb: "Export, import or wipe everything YukiOS keeps in this browser.",
  },
  "pane-network": {
    icon: "fas fa-wifi",
    blurb: "Choose CDN mirrors and the transport for proxied browsing.",
  },
  "pane-audio": {
    icon: "fas fa-volume-high",
    blurb: "Volume, mixer levels and the sounds YukiOS makes.",
  },
  "pane-about": {
    icon: "fas fa-circle-info",
    blurb: "Version, hardware details and the people behind YukiOS.",
  },
  "pane-ruffle": {
    icon: "fas fa-bolt",
    blurb: "Tune how Flash content looks, plays and behaves in Ruffle.",
  },
  "pane-gaming": {
    icon: "fab fa-steam",
    blurb: "Library, launch and storefront options for Yuki Steam.",
  },
  "pane-disks": {
    icon: "fas fa-hdd",
    blurb: "See how much space each drive uses.",
  },
  "pane-offline": {
    icon: "fas fa-plane",
    blurb: "Keep apps and assets ready for when the connection drops.",
  },
  "pane-shortcuts": {
    icon: "fas fa-keyboard",
    blurb: "View and remap the keys that drive YukiOS.",
  },
  "pane-accounts": {
    icon: "fas fa-users",
    blurb: "Manage the people who sign in to this device.",
  },
  "pane-tiling": {
    icon: "fas fa-th-large",
    blurb: "Gaps, layouts and rules for the tiling window manager.",
  },
  "pane-chromeos": {
    icon: "fab fa-chrome",
    blurb: "Options for the Chrome OS session mode.",
  },
  "pane-win11": {
    icon: "fab fa-windows",
    blurb: "Options for the Windows 11 session mode.",
  },
};

const FALLBACK_ICON = "fas fa-cog";

export function renderPaneHeader(paneId, safeTitle, iconOverride) {
  const meta = PANE_META[paneId] || {};
  const icon = iconOverride || meta.icon || FALLBACK_ICON;
  const blurb = meta.blurb
    ? `<span class="settings-category-blurb">${meta.blurb}</span>`
    : "";
  return `
    <header class="settings-category-header">
      <span class="settings-category-icon"><i class="${icon}"></i></span>
      <span class="settings-category-text">
        <span class="settings-category-title">${safeTitle}</span>
        ${blurb}
      </span>
    </header>`;
}
