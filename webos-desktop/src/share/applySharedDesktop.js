// Runs first at boot. If the URL carries a share link, offer to apply it in a styled card, then reload clean.
import { parseShareHash, describeShare, SHARE_PREFIX } from "./desktopShare.js";

function showCard(data, onApply, onDismiss) {
  const labels = describeShare(data);
  const root = document.createElement("div");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Apply shared desktop");
  root.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:16px;";
  const chips = labels
    .map(
      (l) =>
        `<span style="font-size:14px;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);">${l}</span>`,
    )
    .join("");
  root.innerHTML = `
    <div style="width:min(440px,100%);box-sizing:border-box;padding:24px;border-radius:16px;background:#1b1b1f;color:#f4f4f5;border:1px solid rgba(255,255,255,.15);box-shadow:0 20px 60px rgba(0,0,0,.6);">
      <div style="font-size:22px;font-weight:700;margin-bottom:8px;">Try this desktop look?</div>
      <div style="font-size:16px;line-height:1.5;color:#d0d0d6;margin-bottom:14px;">Someone shared their setup with you. It will change:</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">${chips}</div>
      <div style="font-size:14px;color:#a8a8b2;margin-bottom:20px;">Your files, apps and accounts stay untouched. You can change it back in Settings.</div>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
        <button data-act="no" style="font-size:16px;font-weight:600;padding:11px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#f4f4f5;cursor:pointer;">Not now</button>
        <button data-act="yes" style="font-size:16px;font-weight:700;padding:11px 20px;border-radius:10px;border:0;background:var(--brand,#fa1e4e);color:#fff;cursor:pointer;">Apply look</button>
      </div>
    </div>`;
  const close = () => root.remove();
  root.addEventListener("click", (e) => {
    const act = e.target.closest && e.target.closest("button")?.dataset.act;
    if (act === "yes") onApply();
    else if (act === "no" || e.target === root) {
      close();
      onDismiss();
    }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
      onDismiss();
    }
  });
  document.body.appendChild(root);
  root.querySelector('[data-act="yes"]')?.focus();
}

(function applySharedDesktop() {
  const hash = window.location.hash;
  if (!hash || !hash.startsWith(SHARE_PREFIX)) return;
  const data = parseShareHash(hash);
  const clean = window.location.pathname + window.location.search;
  if (!data) {
    history.replaceState(null, "", clean);
    return;
  }
  const show = () =>
    showCard(
      data,
      () => {
        try {
          for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
        } catch {
          return;
        }
        window.location.replace(clean);
      },
      () => history.replaceState(null, "", clean),
    );
  if (document.body) show();
  else document.addEventListener("DOMContentLoaded", show, { once: true });
})();
