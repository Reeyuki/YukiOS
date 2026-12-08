import { StorageKeys, os, $, createElement } from "./framework.js";
import { parseBool } from "./utils/utils.js";

// All units here are expected to have adult ads disabled in Adsterra.
// Removed for good: native banner 5f797791... (clickbait). A null key means "never render".
const NETLIFY_KEYS = {
  rectangle: "914131b4a8e7414d1576d6d7c5a6c87f", // 300x250
  leaderboard: "28c33f91ee21bcf1063e489aae3024f8", // 728x90
  banner468: "66095aa642a3a95fbc1eda8716d518dd", // 468x60
  banner320: "30c132504a26e2ffb084ae7e496539fb", // 320x50 mobile banner
  skyscraper: "ee9dc67de90729e2804aa8aba6454ec8", // 160x600
  storeWide: null,
  storeRect: null,
};

// Units registered for the yukios.pages.dev site (served from bauval.org).
const PAGES_KEYS = {
  rectangle: "842eed8b34b3ccb7970a69f1ef5ffdca", // 300x250
  leaderboard: "31738b57f6ba9c047d97752226658f95", // 728x90
  banner468: "9253bedd830c1688db8a1aaed184e94e", // 468x60
  banner320: "99dea46d77b07638ec19062f295f2e72", // 320x50
  skyscraper: "488ac76841ee46350d03fbe44adfd5e8", // 160x600
  storeWide: null,
  storeRect: null,
};

// Units registered for the yukios.edgeone.app site (served from bauval.org).
const EDGEONE_KEYS = {
  rectangle: "dbd6f5bed17a00c05903fea29f33e8a1", // 300x250
  leaderboard: "376d2b5e5e1597e826fb3c0e0cd56728", // 728x90
  banner468: "7593ab99fe2c6f3b515815ff246bfc79", // 468x60
  banner320: "aa63ab00d88bfe082d2004baaadd89f1", // 320x50
  skyscraper: "0b8684af47a40f278fff02a7e634c755", // 160x600
  storeWide: null,
  storeRect: null,
};

const HOST = window.location.hostname;
const IS_PAGES_DEV = /(^|\.)yukios\.pages\.dev$/.test(HOST);
const IS_EDGEONE = /(^|\.)yukios\.edgeone\.app$/.test(HOST);
const IS_NETLIFY = /(^|[.-])yukios\.netlify\.app$/.test(HOST);
const IS_LOCAL = HOST === "localhost" || HOST === "127.0.0.1";

// Ads only run on hosts registered in Adsterra (plus localhost for testing),
// so mirrors and embeds of YukiOS never serve our units.
const ADS_HOST_ALLOWED = IS_PAGES_DEV || IS_EDGEONE || IS_NETLIFY || IS_LOCAL;

// Each Adsterra site has its own units. Pick the set for the current host.
export const ADSTERRA_KEYS = IS_PAGES_DEV
  ? PAGES_KEYS
  : IS_EDGEONE
    ? EDGEONE_KEYS
    : NETLIFY_KEYS;

const BAUVAL_KEYS = new Set(
  [...Object.values(PAGES_KEYS), ...Object.values(EDGEONE_KEYS)].filter(
    Boolean,
  ),
);
const BICEA_KEYS = new Set(Object.values(NETLIFY_KEYS).filter(Boolean));

export function adScriptUrl(key) {
  if (BAUVAL_KEYS.has(key)) return `https://bauval.org/22/${key}`;
  return BICEA_KEYS.has(key)
    ? `https://bicea.org/22/${key}`
    : `https://www.highperformanceformat.com/${key}/invoke.js`;
}

export function hardenAdEnvironment() {
  if (window.__yukiAdHardened) return;
  window.__yukiAdHardened = true;
  const originalOpen = window.open ? window.open.bind(window) : null;
  window.open = function (url, name, features) {
    const activation = navigator.userActivation;
    if (activation && !activation.isActive) {
      return null;
    }
    return originalOpen ? originalOpen(url, name, features) : null;
  };
}

hardenAdEnvironment();

const CONSENT_KEY = "yukiOS_ad_consent";

// EU/UK-style regions (by browser time zone) must opt in before ads load.
function needsAdConsent() {
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {}
  return /^(Europe\/(?!Istanbul$)|Atlantic\/(Canary|Madeira|Azores|Faroe))/.test(
    tz,
  );
}

function readConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
}

export function resetAdConsent() {
  try {
    localStorage.removeItem(CONSENT_KEY);
  } catch {}
  showAdConsentBanner();
}

export function showAdConsentBanner() {
  if (!ADS_HOST_ALLOWED || !needsAdConsent() || readConsent()) return;
  const build = () => {
    const bar = document.createElement("div");
    bar.setAttribute(
      "style",
      "position:fixed;right:16px;bottom:16px;width:min(300px,calc(100vw - 32px));z-index:2147483000;background:rgba(18,19,22,.94);color:#e6e3dc;border:1px solid #26272b;border-radius:2px;padding:12px 14px;font:13px/1.45 sans-serif;display:flex;gap:8px;align-items:center;flex-wrap:wrap;box-shadow:0 8px 24px rgba(0,0,0,.4)",
    );
    const msg = document.createElement("span");
    msg.textContent =
      "YukiOS shows ads from a third party that may use cookies. ";
    const link = document.createElement("a");
    link.href = "/privacy.html";
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Privacy";
    link.style.color = "#d97706";
    msg.appendChild(link);
    bar.appendChild(msg);
    for (const [label, value] of [
      ["Accept", "granted"],
      ["Decline", "denied"],
    ]) {
      const btn = document.createElement("button");
      btn.textContent = label;
      btn.setAttribute(
        "style",
        `padding:5px 12px;border-radius:2px;border:1px solid #555;color:#fff;cursor:pointer;background:${value === "granted" ? "#d97706" : "#222"}`,
      );
      btn.addEventListener("click", () => {
        try {
          localStorage.setItem(CONSENT_KEY, value);
        } catch {}
        bar.remove();
      });
      bar.appendChild(btn);
    }
    document.body.appendChild(bar);
  };
  if (document.body) build();
  else document.addEventListener("DOMContentLoaded", build);
}

showAdConsentBanner();

export function shouldEnableAds() {
  if (!ADS_HOST_ALLOWED) return false;
  if (needsAdConsent() && readConsent() !== "granted") return false;
  const hostname = window.location.hostname;
  if (hostname.includes("vercel")) {
    return false;
  }
  const adsDisabled = parseBool(os.storage.get(StorageKeys.adsDisabled));
  if (adsDisabled) {
    return false;
  }
  return true;
}

let adQueue = Promise.resolve();

export function injectAdsterraAd(
  containerId,
  key,
  width,
  height,
  delay = 0,
  format = "iframe",
) {
  if (!key || !shouldEnableAds()) return;
  const doInject = () => {
    const slot = $("#" + containerId);
    if (!slot || slot.dataset.adLoaded === "1") return;
    slot.dataset.adLoaded = "1";
    // The ad script reads a global (atOptions), so load units one at a time.
    adQueue = adQueue.then(
      () =>
        new Promise((resolve) => {
          const cfgScript = createElement("script");
          cfgScript.text = `atOptions = { 'key': '${key}', 'format': '${format}', 'height': ${height}, 'width': ${width}, 'params': {} };`;
          slot.appendChild(cfgScript);
          const invokeScript = createElement("script");
          invokeScript.src = adScriptUrl(key);
          invokeScript.setAttribute("data-cfasync", "false");
          invokeScript.async = true;
          invokeScript.onload = invokeScript.onerror = () => resolve();
          slot.appendChild(invokeScript);
          setTimeout(resolve, 4000);
        }),
    );
  };

  // Load only once the slot is actually on screen (better viewability and CPM).
  const whenVisible = () => {
    const slot = $("#" + containerId);
    if (!slot) return;
    if (typeof IntersectionObserver !== "function") {
      doInject();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          doInject();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(slot);
  };

  if (delay > 0) {
    setTimeout(whenVisible, delay);
  } else {
    whenVisible();
  }
}

// Picks the widest banner that fits the slot's parent: 728x90, 468x60 or 320x50.
export function pickBanner(availableWidth) {
  if (availableWidth >= 760 && ADSTERRA_KEYS.leaderboard)
    return { key: ADSTERRA_KEYS.leaderboard, width: 728, height: 90 };
  if (availableWidth >= 500 && ADSTERRA_KEYS.banner468)
    return { key: ADSTERRA_KEYS.banner468, width: 468, height: 60 };
  if (availableWidth >= 330 && ADSTERRA_KEYS.banner320)
    return { key: ADSTERRA_KEYS.banner320, width: 320, height: 50 };
  return null;
}

export function injectBannerAd(containerId, delay = 0) {
  const slot = $("#" + containerId);
  if (!slot) return false;
  const pick = pickBanner(slot.parentElement?.clientWidth || window.innerWidth);
  if (!pick) {
    slot.closest(".store-ad-block, .deck-ad-block")?.remove();
    return false;
  }
  slot.style.minHeight = `${pick.height}px`;
  injectAdsterraAd(containerId, pick.key, pick.width, pick.height, delay);
  return true;
}

// Native banner removed: it served adult ads. Kept as a no-op for callers.
export function injectNativeAd() {}

export function maybeTriggerSmartlink() {
  return;
}

export function initPopunder() {
  return;
}

// Hides empty ad wrappers, but only when ads are disabled for this user.
export function suppressAdBlocks(container) {
  if (!container || shouldEnableAds()) return;
  container
    .querySelectorAll(".store-ad-block, [id^='container-']")
    .forEach((el) => {
      el.style.display = "none";
    });
}

export function buildGameAdBannerHtml(key) {
  if (!key) return "";
  return `<div id="yukios-game-ad-banner">
  <div class="yukios-game-ad-label">Advertisement</div>
  <button class="yukios-game-ad-close" title="Close advertisement">&times;</button>
  <div id="yukios-game-ad-slot"></div>
</div>
<style>
#yukios-game-ad-banner{position:fixed;top:0;left:0;right:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;gap:12px;padding:8px;background:rgba(16,16,22,0.92);border-bottom:1px solid rgba(255,255,255,0.08);font-family:system-ui,Segoe UI,Roboto,Arial,sans-serif}
#yukios-game-ad-banner .yukios-game-ad-label{font-size:11px;color:rgba(255,255,255,0.6);letter-spacing:1px;text-transform:uppercase;white-space:nowrap}
#yukios-game-ad-banner .yukios-game-ad-close{position:absolute;top:8px;right:8px;border:none;background:rgba(255,255,255,0.1);color:#fff;width:24px;height:24px;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}
#yukios-game-ad-banner .yukios-game-ad-close:hover{background:rgba(255,255,255,0.2)}
</style>
<script>
(function(){
  function init(){
    var banner=document.getElementById('yukios-game-ad-banner');
    if(!banner) return;
    var close=banner.querySelector('.yukios-game-ad-close');
    if(close) close.addEventListener('click',function(){ banner.remove(); });
    var slot=document.getElementById('yukios-game-ad-slot');
    if(!slot) return;
    var cfg=document.createElement('script');
    cfg.text="atOptions = { 'key': '${key}', 'format': 'iframe', 'height': 90, 'width': 728, 'params': {} };";
    slot.appendChild(cfg);
    var invoke=document.createElement('script');
    invoke.src='${adScriptUrl(key)}';
    invoke.setAttribute('data-cfasync','false');
    invoke.async=true;
    slot.appendChild(invoke);
  }
  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
  window.addEventListener('load',init);
})();
</script>`;
}
