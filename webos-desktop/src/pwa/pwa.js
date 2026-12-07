let didReloadForUpdate = false;

let toastShown = false;

function showUpdateToast(waiting) {
  if (toastShown) return;
  toastShown = true;
  const bar = document.createElement("div");
  bar.style.cssText =
    "position:fixed;right:16px;bottom:16px;z-index:2147483647;display:flex;gap:10px;align-items:center;padding:10px 14px;border-radius:8px;background:#1e1e1e;color:#eee;font:14px system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4)";
  const text = document.createElement("span");
  text.textContent = "Update available";
  const apply = document.createElement("button");
  apply.textContent = "Reload";
  apply.style.cssText =
    "border:0;border-radius:6px;padding:5px 10px;background:#4a90e2;color:#fff;cursor:pointer";
  const dismiss = document.createElement("button");
  dismiss.textContent = "Later";
  dismiss.style.cssText =
    "border:0;border-radius:6px;padding:5px 10px;background:transparent;color:#aaa;cursor:pointer";
  apply.onclick = () => {
    didReloadForUpdate = true;
    waiting.postMessage({ type: "SKIP_WAITING" });
  };
  dismiss.onclick = () => bar.remove();
  bar.append(text, apply, dismiss);
  document.body.appendChild(bar);
}

function onNewServiceWorker(registration) {
  const waiting = registration.waiting;
  if (!waiting) return;
  if (!navigator.serviceWorker.controller) return;
  showUpdateToast(waiting);
}

export function registerPWA() {
  if (!("serviceWorker" in navigator)) return;
  if (!import.meta.env.PROD) return;

  window.addEventListener("load", async () => {
    try {
      const swUrl = new URL("sw.js", window.location.href).toString();
      const scope = new URL("./", window.location.href).pathname;
      const registration = await navigator.serviceWorker.register(swUrl, {
        scope,
        updateViaCache: "none",
      });

      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed")
            onNewServiceWorker(registration);
        });
      });

      if (registration.waiting) onNewServiceWorker(registration);

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (didReloadForUpdate) window.location.reload();
      });

      const tryUpdate = () => registration.update().catch(() => {});
      window.addEventListener("focus", tryUpdate);
      setInterval(tryUpdate, 60 * 60 * 1000);
    } catch {}
  });
}
