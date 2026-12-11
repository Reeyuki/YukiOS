import { getWispUrl } from "./wispConfig.js";

const SCRAMJET_TEMPLATE_PATH = "/sapps/set-template.html";

export function canUseScramjetViewport() {
  try {
    return (
      (window.location.protocol === "http:" ||
        window.location.protocol === "https:") &&
      Boolean(navigator.serviceWorker)
    );
  } catch {
    return false;
  }
}

export function buildScramjetViewportSrc(targetUrl, wispUrl) {
  return (
    window.location.origin +
    SCRAMJET_TEMPLATE_PATH +
    "?wisp=" +
    encodeURIComponent(wispUrl || getWispUrl()) +
    "&target=" +
    encodeURIComponent(targetUrl)
  );
}

export function loadScramjetViewport(viewport, targetUrl, wispUrl) {
  viewport.removeAttribute("srcdoc");
  viewport.src = buildScramjetViewportSrc(targetUrl, wispUrl);
  return {
    handled: true,
    url: targetUrl,
    title: targetUrl,
    usedWispUrl: wispUrl || "",
    fallbackUsed: false,
  };
}
