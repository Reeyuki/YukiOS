export const VIEWS = ["nowPlaying", "library", "rip", "burn", "sync"];

export const VIEW_LABELS = {
  nowPlaying: "Now Playing",
  library: "Library",
  rip: "Rip",
  burn: "Burn",
  sync: "Sync",
};

const TABS = [
  { tab: "play", label: "Play", icon: "play" },
  { tab: "burn", label: "Burn", icon: "compact-disc" },
  { tab: "sync", label: "Sync", icon: "rotate" },
];

const COLUMNS = [
  { key: "album", label: "Album" },
  { key: "trackNumber", label: "#" },
  { key: "title", label: "Title" },
  { key: "duration", label: "Length" },
  { key: "rating", label: "Rating" },
  { key: "contributingArtist", label: "Contributing artist" },
  { key: "composer", label: "Composer" },
];

export function renderSegments(values, current, attribute, extraClass) {
  const buttons = values
    .map(
      (value) =>
        `<button class="wmp-segment${value === current ? " is-active" : ""}" data-${attribute}="${value}">${value}</button>`,
    )
    .join("");
  return `<div class="wmp-segmented ${extraClass}">${buttons}</div>`;
}

function renderTabs() {
  return TABS.map(
    (item) => `
      <button class="wmp-tab${item.tab === "play" ? " is-active" : ""}" data-tab="${item.tab}" title="${item.label}">
        <i class="fas fa-${item.icon}"></i>
        <span>${item.label}</span>
      </button>
    `,
  ).join("");
}

function renderSubTabs(active) {
  return `
    <div class="wmp-subtabs">
      <button class="wmp-subtab${active === "burn" ? " is-active" : ""}" data-subview="burn">Burn</button>
      <button class="wmp-subtab${active === "rip" ? " is-active" : ""}" data-subview="rip">Rip</button>
    </div>
  `;
}

function renderChrome() {
  return `
    <div class="wmp-chrome">
      <div class="wmp-chrome-left">
        <div class="wmp-nav-buttons">
          <button class="wmp-nav-btn wmp-back" title="Back"><i class="fas fa-circle-chevron-left"></i></button>
          <button class="wmp-nav-btn wmp-forward" title="Forward"><i class="fas fa-circle-chevron-right"></i></button>
        </div>
      </div>
      <div class="wmp-tabs">${renderTabs()}</div>
      <div class="wmp-chrome-tools">
        <button class="wmp-tool wmp-open-files" title="Open files (Ctrl+O)"><i class="fas fa-folder-open"></i></button>
        <button class="wmp-tool wmp-open-folder" title="Open folder (Ctrl+Shift+O)"><i class="fas fa-folder-plus"></i></button>
        <button class="wmp-tool wmp-menu-btn" title="Menu"><i class="fas fa-bars"></i></button>
      </div>
    </div>
  `;
}

function renderNavPane() {
  return `
    <aside class="wmp-navpane">
      <div class="wmp-nav-section">
        <div class="wmp-nav-title">Playlists</div>
        <button class="wmp-nav-item" data-nav="nowPlaying"><i class="fas fa-play"></i><span>Now Playing</span></button>
        <div class="wmp-playlist-list"></div>
        <button class="wmp-nav-action wmp-create-playlist"><i class="fas fa-plus"></i><span>Create playlist</span></button>
      </div>
      <div class="wmp-nav-section">
        <button class="wmp-tree-toggle is-open" data-tree="music">
          <i class="fas fa-caret-right"></i>
          <span>Music</span>
        </button>
        <div class="wmp-tree-children">
          <button class="wmp-nav-item" data-nav="music"><i class="fas fa-music"></i><span>All music</span></button>
          <button class="wmp-nav-item" data-nav="artists"><i class="fas fa-user"></i><span>Artist</span></button>
          <button class="wmp-nav-item" data-nav="albums"><i class="fas fa-compact-disc"></i><span>Album</span></button>
          <button class="wmp-nav-item" data-nav="genres"><i class="fas fa-tags"></i><span>Genre</span></button>
        </div>
      </div>
      <div class="wmp-nav-section">
        <div class="wmp-nav-title">Videos</div>
        <button class="wmp-nav-item" data-nav="videos"><i class="fas fa-film"></i><span>All videos</span></button>
      </div>
      <div class="wmp-nav-section">
        <div class="wmp-nav-title">Pictures</div>
        <button class="wmp-nav-item" data-nav="pictures"><i class="fas fa-image"></i><span>All pictures</span></button>
      </div>
    </aside>
  `;
}

function renderNowPlayingView() {
  return `
    <section class="wmp-view wmp-view-now-playing" data-view-panel="nowPlaying">
      <div class="wmp-stage">
        <video class="wmp-media" playsinline></video>
        <img class="wmp-stage-image" alt="">
        <div class="wmp-stage-art">
          <div class="wmp-art-cover"><i class="fas fa-music"></i></div>
          <div class="wmp-art-title"></div>
          <div class="wmp-art-artist"></div>
        </div>
        <canvas class="wmp-visualizer"></canvas>
        <div class="wmp-stage-placeholder">
          <div class="wmp-placeholder-logo"><i class="fas fa-circle-play"></i></div>
          <div class="wmp-placeholder-title">Windows Media Player</div>
          <div class="wmp-placeholder-hint">Drag music, video or pictures here</div>
        </div>
        <div class="wmp-stage-now">
          <span class="wmp-now-title">Nothing playing</span>
          <span class="wmp-now-artist"></span>
        </div>
        <div class="wmp-stage-seek">
          <span class="wmp-time wmp-elapsed">0:00</span>
          <input class="wmp-seek" type="range" min="0" max="1000" value="0">
          <span class="wmp-time wmp-remaining">0:00</span>
        </div>
        <div class="wmp-stage-overlay">
          <div class="wmp-stage-actions">
            <button class="wmp-stage-btn wmp-stage-playlist" title="Playlist"><i class="fas fa-list"></i></button>
            <button class="wmp-stage-btn wmp-stage-fullscreen" title="Fullscreen"><i class="fas fa-expand"></i></button>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderLibraryView() {
  const columns = COLUMNS.map(
    (column) => `
      <button class="wmp-col wmp-col-${column.key}" data-sort="${column.key}">${column.label}<i class="fas fa-sort"></i></button>
    `,
  ).join("");

  return `
    <section class="wmp-view wmp-view-library is-active" data-view-panel="library">
      <div class="wmp-library-toolbar">
        <div class="wmp-library-title">
          <i class="fas fa-compact-disc"></i>
          <span class="wmp-library-crumb">Library &gt; Music &gt; All music</span>
        </div>
        <div class="wmp-library-actions">
          <button class="wmp-toolbar-menu wmp-organize"><i class="fas fa-sliders"></i><span>Organize</span><i class="fas fa-caret-down"></i></button>
          <button class="wmp-toolbar-menu wmp-stream"><i class="fas fa-tower-broadcast"></i><span>Stream</span><i class="fas fa-caret-down"></i></button>
          <button class="wmp-toolbar-menu wmp-create-playlist-top"><i class="fas fa-plus"></i><span>Create playlist</span><i class="fas fa-caret-down"></i></button>
          <div class="wmp-search">
            <i class="fas fa-search"></i>
            <input class="wmp-search-input" type="search" placeholder="Search library">
            <button class="wmp-search-menu" title="Search options"><i class="fas fa-caret-down"></i></button>
          </div>
          <div class="wmp-view-switch">
            <button class="wmp-view-btn is-active" data-library-view="details" title="Details"><i class="fas fa-list"></i></button>
            <button class="wmp-view-btn" data-library-view="tiles" title="Tiles"><i class="fas fa-table-cells-large"></i></button>
          </div>
          <button class="wmp-help-btn" title="Help"><i class="fas fa-circle-question"></i></button>
        </div>
      </div>
      <div class="wmp-library-content">
        <div class="wmp-table">
          <div class="wmp-table-head">${columns}</div>
          <div class="wmp-table-body"></div>
        </div>
      </div>
    </section>
  `;
}

function renderRipView(settings) {
  return `
    <section class="wmp-view wmp-view-rip" data-view-panel="rip">
      <div class="wmp-page">
        ${renderSubTabs("rip")}
        <div class="wmp-page-head">
          <h2>Rip</h2>
          <p>Import audio and video from a folder into your library.</p>
        </div>
        <div class="wmp-card">
          <div class="wmp-form-row">
            <div class="wmp-field">
              <span>Format</span>
              ${renderSegments(["MP3", "WMA", "FLAC", "Keep original"], settings.ripFormat || "MP3", "rip-format", "wmp-rip-format-group")}
            </div>
            <div class="wmp-field">
              <span>Audio quality</span>
              ${renderSegments(["High", "Medium", "Low"], settings.ripQuality || "High", "rip-quality", "wmp-rip-quality-group")}
            </div>
          </div>
          <div class="wmp-form-actions">
            <button class="wmp-primary-btn wmp-rip-import"><i class="fas fa-folder-open"></i> Import folder to library</button>
          </div>
          <p class="wmp-hint">CD ripping is not available in the browser. Importing a folder reads its media files into the library.</p>
        </div>
        <div class="wmp-section-title">Recently imported</div>
        <div class="wmp-rip-list"></div>
      </div>
    </section>
  `;
}

function renderBurnView() {
  return `
    <section class="wmp-view wmp-view-burn" data-view-panel="burn">
      <div class="wmp-page">
        ${renderSubTabs("burn")}
        <div class="wmp-page-head">
          <h2>Burn</h2>
          <p>Prepare files for an audio or data disc.</p>
        </div>
        <div class="wmp-card">
          <div class="wmp-honest-status">
            <i class="fas fa-circle-info"></i>
            <span>No disc burner is available in this browser. You can still build and edit a burn list.</span>
          </div>
          <div class="wmp-form-actions">
            <button class="wmp-secondary-btn wmp-burn-add"><i class="fas fa-plus"></i> Add now playing</button>
            <button class="wmp-secondary-btn wmp-burn-clear"><i class="fas fa-trash"></i> Clear list</button>
            <button class="wmp-primary-btn wmp-burn-start" disabled><i class="fas fa-compact-disc"></i> Start burn</button>
          </div>
          <div class="wmp-manage-list wmp-burn-manage"></div>
        </div>
      </div>
    </section>
  `;
}

function renderSyncView() {
  return `
    <section class="wmp-view wmp-view-sync" data-view-panel="sync">
      <div class="wmp-page">
        <div class="wmp-page-head">
          <h2>Sync</h2>
          <p>Prepare files for a portable device.</p>
        </div>
        <div class="wmp-card">
          <div class="wmp-honest-status">
            <i class="fas fa-circle-info"></i>
            <span>No portable device is connected. You can still build and edit a sync list.</span>
          </div>
          <div class="wmp-form-row">
            <label class="wmp-field">
              <span>Device</span>
              <input class="wmp-input wmp-sync-device" type="text" placeholder="Portable device">
            </label>
          </div>
          <div class="wmp-form-actions">
            <button class="wmp-secondary-btn wmp-sync-add"><i class="fas fa-plus"></i> Add now playing</button>
            <button class="wmp-secondary-btn wmp-sync-clear"><i class="fas fa-trash"></i> Clear list</button>
            <button class="wmp-primary-btn wmp-sync-start" disabled><i class="fas fa-rotate"></i> Start sync</button>
          </div>
          <div class="wmp-manage-list wmp-sync-manage"></div>
        </div>
      </div>
    </section>
  `;
}

function renderListPane() {
  return `
    <aside class="wmp-listpane">
      <div class="wmp-listpane-head">
        <span class="wmp-listpane-title">Now Playing</span>
        <div class="wmp-listpane-actions">
          <button class="wmp-icon-btn wmp-list-clear" title="Clear list"><i class="fas fa-trash"></i></button>
          <button class="wmp-icon-btn wmp-list-collapse" title="Collapse"><i class="fas fa-chevron-right"></i></button>
        </div>
      </div>
      <div class="wmp-listpane-items"></div>
      <div class="wmp-listpane-foot">
        <span class="wmp-list-count">0 items</span>
        <span class="wmp-list-total">0:00</span>
      </div>
    </aside>
  `;
}

function renderTransport() {
  return `
    <div class="wmp-transport">
      <div class="wmp-pill">
        <button class="wmp-ctl wmp-shuffle" title="Shuffle"><i class="fas fa-shuffle"></i></button>
        <button class="wmp-ctl wmp-repeat" title="Repeat"><i class="fas fa-repeat"></i><span class="wmp-repeat-badge"></span></button>
        <button class="wmp-ctl wmp-stop" title="Stop"><i class="fas fa-square"></i></button>
        <button class="wmp-ctl wmp-prev" title="Previous"><i class="fas fa-backward-step"></i></button>
        <button class="wmp-ctl wmp-play wmp-play-large" title="Play"><i class="fas fa-play"></i></button>
        <button class="wmp-ctl wmp-next" title="Next"><i class="fas fa-forward-step"></i></button>
      </div>
      <div class="wmp-volume-group">
        <button class="wmp-ctl wmp-mute" title="Mute"><i class="fas fa-volume-high"></i></button>
        <input class="wmp-volume" type="range" min="0" max="100" value="80">
        <button class="wmp-ctl wmp-playlist-toggle" title="Playlist"><i class="fas fa-list"></i></button>
        <button class="wmp-ctl wmp-fullscreen-2" title="Fullscreen"><i class="fas fa-expand"></i></button>
      </div>
    </div>
  `;
}

export function renderMediaPlayerUI(settings) {
  return `
    <div class="wmp-app" tabindex="-1">
      ${renderChrome()}
      <div class="wmp-body">
        ${renderNavPane()}
        <main class="wmp-main">
          ${renderNowPlayingView()}
          ${renderLibraryView()}
          ${renderRipView(settings)}
          ${renderBurnView()}
          ${renderSyncView()}
        </main>
        ${renderListPane()}
      </div>
      ${renderTransport()}
      <div class="wmp-statusbar">
        <span class="wmp-status-text"></span>
        <span class="wmp-status-right"></span>
      </div>
      <div class="wmp-context-menu"></div>
    </div>
  `;
}
