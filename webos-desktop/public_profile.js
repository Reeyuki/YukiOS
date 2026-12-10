import { GAME_CATALOG } from "./game_catalog.js";

const SITE_CDN = "https://gcore.jsdelivr.net/gh/Reeyuki/yukios@main";
const FALLBACK_GAME_ICON =
  "https://gcore.jsdelivr.net/gh/PapirusDevelopmentTeam/papirus-icon-theme@master/Papirus/22x22/apps/preferences-desktop-gaming.svg";

const AVATAR_FILES = [
  "guest.webp",
  "helltaker.jpg",
  "stardew.webp",
  "hollowKnight.webp",
  "fancypants2.webp",
  "isaac.webp",
  "angryBirds.webp",
  "nso.webp",
  "alienHominid.webp",
  "celeste.webp",
  "undertale.webp",
  "omori.webp",
  "inscryption.webp",
  "sonic.webp",
  "mario.webp",
  "pvz.webp",
  "cookie.webp",
  "slime.webp",
  "doodle.webp",
  "star.webp",
  "night.webp",
  "brotato.webp",
  "vampireSurvivors.webp",
  "ultrakill.webp",
  "fez.webp",
  "geometryDash.webp",
  "pac-man.webp",
  "pokemonred.webp",
  "fnaf1.webp",
  "ddlc.webp",
  "bendy.webp",
  "clusterRush.webp",
];
const AVATAR_BASE =
  "https://gcore.jsdelivr.net/gh/Reeyuki/yukios@main/static/icons/";
const YUKIOS_URL = "https://yukios.pages.dev";

function clip(value, max) {
  if (typeof value !== "string") return "";
  return value.length > max ? value.slice(0, max) : value;
}

function toInt(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function toIsoString(value) {
  if (typeof value === "string") return value.slice(0, 40);
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return new Date(n > 1e12 ? n : n * 1000).toISOString().slice(0, 40);
}

function minutesOf(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function sanitizePresence(value) {
  return value === "online" || value === "invisible" || value === "offline"
    ? value
    : "";
}

export async function fetchPublicProfile(env, userId) {
  const userRow = await env.DB.prepare(
    "SELECT user_id, username, avatar_index, bio, presence, created_at, last_seen FROM live_users WHERE user_id = ?",
  )
    .bind(userId)
    .first();
  if (!userRow) return null;

  const activityRow = await env.DB.prepare(
    "SELECT app, game_title, game_icon, avatar_index, started_at, updated_at FROM live_activity WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1",
  )
    .bind(userId)
    .first();

  let nowPlaying = null;
  if (
    activityRow &&
    (clip(activityRow.app, 64) || clip(activityRow.game_title, 200))
  ) {
    nowPlaying = {
      app: clip(activityRow.app, 64),
      gameTitle: clip(activityRow.game_title, 200),
      gameIcon: clip(activityRow.game_icon, 512),
      startedAt: toIsoString(activityRow.started_at),
    };
  }

  const totalRow = await env.DB.prepare(
    "SELECT COALESCE(SUM(minutes), 0) AS total FROM user_playtime WHERE user_id = ?",
  )
    .bind(userId)
    .first();

  const topRows = await env.DB.prepare(
    "SELECT app, minutes, last_played FROM user_playtime WHERE user_id = ? ORDER BY minutes DESC LIMIT 5",
  )
    .bind(userId)
    .all();

  const playtimeTop = (topRows.results || []).map((row) => ({
    app: clip(row.app, 64),
    minutes: minutesOf(row.minutes),
    lastPlayed: toIsoString(row.last_played),
  }));

  const achCountRow = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM user_achievements WHERE user_id = ?",
  )
    .bind(userId)
    .first();

  const achRecentRows = await env.DB.prepare(
    "SELECT unlocked_at FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC LIMIT 3",
  )
    .bind(userId)
    .all();

  return {
    user: {
      userId: clip(userId, 64),
      username: clip(userRow.username, 64),
      avatarIndex: toInt(userRow.avatar_index, -1),
      bio: clip(userRow.bio, 300),
      presence: sanitizePresence(userRow.presence),
      createdAt: toIsoString(userRow.created_at),
      lastSeen: toIsoString(userRow.last_seen),
    },
    nowPlaying,
    playtime: {
      totalMinutes: minutesOf(totalRow && totalRow.total),
      top: playtimeTop,
    },
    achievements: {
      total: toInt(achCountRow && achCountRow.total, 0),
      recent: (achRecentRows.results || [])
        .map((row) => toIsoString(row.unlocked_at))
        .filter(Boolean),
    },
  };
}

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function avatarUrl(avatarIndex) {
  const idx =
    Number.isInteger(avatarIndex) &&
    avatarIndex >= 0 &&
    avatarIndex < AVATAR_FILES.length
      ? avatarIndex
      : 0;
  return AVATAR_BASE + AVATAR_FILES[idx];
}

function iconUrl(raw) {
  const value = clip(raw, 512);
  if (!value || value.startsWith("data:") || value.startsWith("fas ")) {
    return FALLBACK_GAME_ICON;
  }
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("/")) return SITE_CDN + value;
  return FALLBACK_GAME_ICON;
}

function humanizeAppId(appId) {
  const id = clip(appId, 64);
  if (!id) return "Unknown";
  return (
    id.charAt(0).toUpperCase() + id.slice(1).replace(/([a-z])([A-Z])/g, "$1 $2")
  );
}

function catalogEntry(appId) {
  const id = clip(appId, 64);
  if (!id) return null;
  return (
    GAME_CATALOG[id] ||
    GAME_CATALOG[
      Object.keys(GAME_CATALOG).find(
        (key) => key.toLowerCase() === id.toLowerCase(),
      ) || ""
    ] ||
    null
  );
}

function gameInfo(appId, storedTitle, storedIcon) {
  const entry = catalogEntry(appId);
  const title =
    clip(storedTitle, 200) || (entry && entry[0]) || humanizeAppId(appId);
  const icon = iconUrl(storedIcon || (entry && entry[1]));
  return { title: title || "Unknown", icon };
}

function formatMinutes(totalMinutes) {
  const minutes = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return mins + "m";
  if (mins === 0) return hours + "h";
  return hours + "h " + mins + "m";
}

function relativeTime(iso) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  const diff = Date.now() - time;
  if (diff < 0) return "just now";
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + "m ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + "h ago";
  const days = Math.floor(hours / 24);
  if (days < 30) return days + "d ago";
  return new Date(time).toISOString().slice(0, 10);
}

function memberYear(iso) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  return String(new Date(time).getUTCFullYear());
}

function presenceLabel(presence) {
  if (presence === "online") return "Online";
  if (presence === "invisible") return "Invisible";
  if (presence === "offline") return "Offline";
  return "";
}

export function publicProfileHTML(data) {
  const user = data && data.user ? data.user : {};
  const username = clip(user.username, 64) || "Anonymous";
  const bio = clip(user.bio, 300);
  const nowPlaying = data && data.nowPlaying ? data.nowPlaying : null;
  const playtime =
    data && data.playtime ? data.playtime : { totalMinutes: 0, top: [] };
  const achievements =
    data && data.achievements ? data.achievements : { total: 0, recent: [] };
  const avatar = avatarUrl(user.avatarIndex);
  const presence = sanitizePresence(user.presence);
  const presenceText = presenceLabel(presence);
  const presenceClass =
    presence === "online" || presence === "invisible" || presence === "offline"
      ? " presence-" + presence
      : "";

  const ogDescription = bio
    ? bio.length > 200
      ? bio.slice(0, 200)
      : bio
    : nowPlaying && nowPlaying.gameTitle
      ? "Playing " + nowPlaying.gameTitle + " on YukiOS"
      : "Playing on YukiOS";

  const topList = playtime.top || [];
  const maxTopMinutes = topList.reduce(
    (max, row) => Math.max(max, minutesOf(row.minutes)),
    0,
  );
  const topRows = topList
    .map((row) => {
      const info = gameInfo(row.app);
      const pct =
        maxTopMinutes > 0
          ? Math.max(
              2,
              Math.round((minutesOf(row.minutes) / maxTopMinutes) * 1000) / 10,
            )
          : 0;
      return (
        '<li class="game"><img src="' +
        esc(info.icon) +
        '" alt="" loading="lazy"><span class="name">' +
        esc(info.title) +
        '</span><span class="time">' +
        esc(formatMinutes(row.minutes)) +
        '</span><span class="bar"><b style="--w:' +
        pct +
        '%"></b></span></li>'
      );
    })
    .join("");

  const nowPlayingInfo =
    nowPlaying && (nowPlaying.gameTitle || nowPlaying.app)
      ? gameInfo(nowPlaying.app, nowPlaying.gameTitle, nowPlaying.gameIcon)
      : null;

  const sinceYear = memberYear(user.createdAt);
  const lastSeenText = relativeTime(user.lastSeen);
  const shortId = String(user.userId || "")
    .replace(/-/g, "")
    .slice(-4)
    .toUpperCase();
  const viewInOsUrl = user.userId
    ? YUKIOS_URL + "/?steamUser=" + encodeURIComponent(user.userId)
    : YUKIOS_URL;

  return (
    "<!DOCTYPE html>\n" +
    '<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    "<title>" +
    esc(username) +
    " on YukiOS</title>\n" +
    '<meta name="description" content="' +
    esc(ogDescription) +
    '">\n' +
    '<meta property="og:title" content="' +
    esc(username) +
    ' on YukiOS">\n' +
    '<meta property="og:description" content="' +
    esc(ogDescription) +
    '">\n' +
    '<meta property="og:image" content="' +
    esc(avatar) +
    '">\n' +
    '<meta name="twitter:card" content="summary">\n' +
    "<style>\n" +
    "@font-face{font-family:'Monocraft';src:url('https://gcore.jsdelivr.net/gh/IdreesInc/Monocraft@main/dist/Monocraft-ttf/Monocraft.ttf') format('truetype');font-display:swap}\n" +
    ":root{--sky:#1a1d3d;--card:#242852;--well:#191c3b;--edge:#0d0f26;--text:#f2eefc;--soft:#c4c2e6;--mute:#9d9bc9;--pink:#ff6f8e;--ice:#7fd6ff;--live:#6ee7a8;--idle:#6b6a94}\n" +
    "*{box-sizing:border-box;margin:0;padding:0}\n" +
    "html,body{min-height:100%}\n" +
    "body{background:var(--sky);color:var(--text);font-family:'Monocraft',ui-monospace,Menlo,Consolas,monospace;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 16px;line-height:1.5}\n" +
    "img{image-rendering:pixelated;display:block}\n" +
    ".card{width:100%;max-width:520px;background:var(--card);border:3px solid var(--edge);box-shadow:8px 8px 0 var(--edge);padding:28px 26px 26px}\n" +
    ".head{display:flex;gap:18px;align-items:center}\n" +
    ".avatar{width:88px;height:88px;object-fit:cover;border:3px solid var(--edge);background:var(--well);flex-shrink:0}\n" +
    ".who{min-width:0}\n" +
    "h1{font-size:26px;font-weight:400;line-height:1.1;word-break:break-word}\n" +
    ".tag{font-size:12px;color:var(--mute);margin-top:4px}\n" +
    ".presence{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--soft);margin-top:10px}\n" +
    ".presence i{width:10px;height:10px;background:var(--idle);flex-shrink:0}\n" +
    ".presence-online i{background:var(--live)}\n" +
    ".presence-invisible i{background:var(--pink)}\n" +
    ".bio{margin-top:22px;font-size:14px;line-height:1.75;color:var(--soft);max-width:60ch;white-space:pre-wrap;word-break:break-word}\n" +
    ".playing{display:flex;align-items:center;gap:12px;margin-top:22px;padding:10px 14px 10px 10px;background:var(--well);border-left:4px solid var(--pink);font-size:14px}\n" +
    ".playing img{width:34px;height:34px;object-fit:cover;flex-shrink:0;background:var(--edge)}\n" +
    ".playing span{color:var(--mute)}\n" +
    ".playing strong{font-weight:400;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n" +
    ".stats{display:flex;gap:36px;flex-wrap:wrap;margin-top:26px}\n" +
    ".stat dt{font-size:13px;color:var(--mute);order:2}\n" +
    ".stat dd{font-size:28px;line-height:1.1;color:var(--text)}\n" +
    ".stat{display:flex;flex-direction:column;gap:6px}\n" +
    "h2{font-size:15px;font-weight:400;margin:30px 0 6px;color:var(--text)}\n" +
    "ol{list-style:none}\n" +
    ".game{display:grid;grid-template-columns:30px 1fr auto;column-gap:12px;row-gap:7px;align-items:center;padding:12px 0}\n" +
    ".game+.game{border-top:2px solid var(--well)}\n" +
    ".game img{width:30px;height:30px;object-fit:cover;background:var(--edge);grid-row:1 / span 2}\n" +
    ".name{font-size:14px;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n" +
    ".time{font-size:14px;color:var(--soft)}\n" +
    ".bar{grid-column:2 / -1;height:8px;background:repeating-linear-gradient(90deg,var(--well) 0 6px,transparent 6px 8px)}\n" +
    ".bar b{display:block;height:100%;width:var(--w);background:repeating-linear-gradient(90deg,var(--ice) 0 6px,transparent 6px 8px)}\n" +
    ".game:first-child .bar b{background:repeating-linear-gradient(90deg,var(--pink) 0 6px,transparent 6px 8px)}\n" +
    ".since{display:flex;gap:6px 24px;flex-wrap:wrap;margin-top:18px;font-size:12px;color:var(--mute)}\n" +
    ".actions{display:flex;gap:14px;margin-top:26px}\n" +
    ".btn{flex:1;font:inherit;font-size:14px;text-align:center;text-decoration:none;padding:14px 12px;border:3px solid var(--edge);border-radius:0;cursor:pointer;box-shadow:4px 4px 0 var(--edge);transition:transform .08s,box-shadow .08s,background-color .08s}\n" +
    ".btn:active{transform:translate(4px,4px);box-shadow:0 0 0 var(--edge)}\n" +
    ".btn:focus-visible{outline:3px solid var(--ice);outline-offset:3px}\n" +
    ".primary{background:var(--pink);color:#2b0f1b}\n" +
    ".primary:hover{background:#ff8aa3}\n" +
    ".secondary{background:var(--well);color:var(--text)}\n" +
    ".secondary:hover{background:#20244a}\n" +
    ".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n" +
    "@media (max-width:420px){.card{padding:22px 18px 20px}.head{gap:14px}.avatar{width:72px;height:72px}h1{font-size:22px}.stats{gap:24px}.actions{flex-direction:column}}\n" +
    "@media (prefers-reduced-motion:reduce){.btn{transition:none}}\n" +
    "</style>\n</head>\n<body>\n" +
    '<main class="card">\n' +
    '<header class="head">\n' +
    '<img class="avatar" src="' +
    esc(avatar) +
    '" alt="' +
    esc(username) +
    "'s avatar\">\n" +
    '<div class="who">\n' +
    "<h1>" +
    esc(username) +
    "</h1>\n" +
    (shortId ? '<p class="tag">#' + esc(shortId) + "</p>\n" : "") +
    (presenceText
      ? '<span class="presence' +
        esc(presenceClass) +
        '"><i></i>' +
        esc(presenceText) +
        "</span>\n"
      : "") +
    "</div>\n" +
    "</header>\n" +
    '<p class="bio">' +
    esc(bio || "No bio yet.") +
    "</p>\n" +
    (nowPlayingInfo
      ? '<div class="playing"><img src="' +
        esc(nowPlayingInfo.icon) +
        '" alt=""><span>Playing</span><strong>' +
        esc(nowPlayingInfo.title) +
        "</strong></div>\n"
      : "") +
    '<dl class="stats">\n' +
    '<div class="stat"><dd>' +
    esc(formatMinutes(playtime.totalMinutes)) +
    "</dd><dt>Total playtime</dt></div>\n" +
    '<div class="stat"><dd>' +
    esc(String(achievements.total)) +
    "</dd><dt>Achievements</dt></div>\n" +
    "</dl>\n" +
    (topRows ? "<h2>Most played</h2>\n<ol>" + topRows + "</ol>\n" : "") +
    '<p class="since">\n' +
    (sinceYear ? "<span>Member since " + esc(sinceYear) + "</span>\n" : "") +
    (lastSeenText ? "<span>Last seen " + esc(lastSeenText) + "</span>\n" : "") +
    "</p>\n" +
    '<div class="actions">\n' +
    '<a class="btn primary" href="' +
    esc(viewInOsUrl) +
    '">View in YukiOS</a>\n' +
    '<button class="btn secondary" id="shareBtn" type="button">Copy profile link</button>\n' +
    "</div>\n" +
    '<p class="sr" id="status" role="status" aria-live="polite"></p>\n' +
    "</main>\n" +
    "<script>\n" +
    "(function(){var btn=document.getElementById('shareBtn');var status=document.getElementById('status');var label=btn.textContent;var timer;" +
    "function done(ok){var text=ok?'Link copied':'Copy failed, copy it from the address bar';btn.textContent=ok?'Link copied':label;status.textContent=text;clearTimeout(timer);timer=setTimeout(function(){btn.textContent=label;status.textContent='';},1800);}" +
    "function legacyCopy(){var t=document.createElement('textarea');t.value=location.href;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();var ok=false;try{ok=document.execCommand('copy');}catch(e){}document.body.removeChild(t);done(ok);}" +
    "btn.addEventListener('click',function(){if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(location.href).then(function(){done(true);},legacyCopy);}else{legacyCopy();}});" +
    "document.querySelectorAll('img').forEach(function(img){img.addEventListener('error',function(){img.style.visibility='hidden';});});" +
    "})();\n" +
    "</script>\n" +
    "</body>\n</html>\n"
  );
}
