import { os } from "../os/index.js";

const listeners = new Set();
let online = typeof navigator === "undefined" ? true : navigator.onLine;

export function isOnline() {
  return online;
}

export function onConnectivityChange(handler) {
  listeners.add(handler);
  return () => listeners.delete(handler);
}

function setOnline(next) {
  if (next === online) return;
  online = next;
  document.documentElement.classList.toggle("is-offline", !online);
  for (const handler of listeners) handler(online);
}

export function initOfflineStatus() {
  document.documentElement.classList.toggle("is-offline", !online);
  window.addEventListener("online", () => setOnline(true));
  window.addEventListener("offline", () => setOnline(false));
}

export async function requireNetwork(featureName) {
  if (online) return true;
  await os.dialog.alert(
    "You are offline",
    `${featureName} needs an internet connection. Reconnect and try again.`,
  );
  return false;
}
