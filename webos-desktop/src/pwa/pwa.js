let didReloadForUpdate = false;

let updateReloadTimer = null;

let toastShown = false;

const FALLBACK_RELOAD_MS = 4000;

function showUpdateToast(registration, waiting) {
  if (toastShown) return;
  toastShown = true;
  const bar = document.createElement("div");
  bar.className = "yk-update";
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  const text = document.createElement("span");
  text.className = "yk-update__text";
  text.textContent = "Update available";
  const apply = document.createElement("button");
  apply.type = "button";
  apply.className = "yk-update__btn yk-update__btn--primary";
  apply.textContent = "Reload";
  const dismiss = document.createElement("button");
  dismiss.type = "button";
  dismiss.className = "yk-update__btn";
  dismiss.textContent = "Later";
  apply.onclick = () => {
    didReloadForUpdate = true;
    const target = registration.waiting || waiting;
    if (!target) {
      window.location.reload();
      return;
    }
    target.postMessage({ type: "SKIP_WAITING" });
    updateReloadTimer = setTimeout(() => {
      window.location.reload();
    }, FALLBACK_RELOAD_MS);
  };
  dismiss.onclick = () => bar.remove();
  bar.append(text, apply, dismiss);
  document.body.appendChild(bar);
}

function onNewServiceWorker(registration) {
  const waiting = registration.waiting;
  if (!waiting) return;
  if (!navigator.serviceWorker.controller) return;
  showUpdateToast(registration, waiting);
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
        if (!didReloadForUpdate) return;
        if (updateReloadTimer) clearTimeout(updateReloadTimer);
        window.location.reload();
      });

      const tryUpdate = () => registration.update().catch(() => {});
      window.addEventListener("focus", tryUpdate);
      setInterval(tryUpdate, 60 * 60 * 1000);
    } catch {}
  });
}
