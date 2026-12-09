import { os, bindEvent } from "../../framework.js";
import { buildShareUrl } from "../../share/desktopShare.js";

const CSS = `
#share-desktop .sd-hero{display:flex;gap:14px;align-items:center;padding:16px;border-radius:12px;background:var(--brand-dim);border:1px solid var(--glass-border);margin-bottom:12px}
#share-desktop .sd-hero i{font-size:26px;color:var(--brand)}
#share-desktop .sd-hero b{display:block;font-size:17px;color:var(--text-primary);margin-bottom:2px}
#share-desktop .sd-hero span{font-size:14px;color:var(--text-secondary);line-height:1.45}
#share-desktop .sd-link{display:flex;gap:8px;align-items:stretch;margin-top:4px}
#share-desktop .sd-link input{flex:1;min-width:0;font-size:14px;padding:10px 12px;border-radius:8px;border:1px solid var(--glass-border);background:var(--bg-secondary);color:var(--text-primary)}
#share-desktop .sd-link input::selection{background:var(--brand);color:#fff}
#share-desktop .sd-btn{font-size:15px;font-weight:600;padding:10px 16px;border-radius:8px;border:1px solid var(--glass-border);background:var(--bg-secondary);color:var(--text-primary);cursor:pointer}
#share-desktop .sd-btn:hover{border-color:var(--brand)}
#share-desktop .sd-btn.primary{background:var(--brand);border-color:var(--brand);color:#fff}
#share-desktop .sd-btn.primary:hover{background:var(--brand-hover,var(--brand))}
#share-desktop .sd-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
#share-desktop .sd-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
#share-desktop .sd-chip{font-size:14px;padding:5px 11px;border-radius:999px;background:var(--brand-dim);color:var(--text-primary);border:1px solid var(--glass-border)}
#share-desktop .sd-note{font-size:14px;color:var(--text-secondary);margin-top:8px;line-height:1.45}
#share-desktop .sd-title{font-size:15px;font-weight:600;color:var(--text-primary)}
`;

export default {
  id: "share-desktop",
  group: "Personalization",
  title: "Share Desktop",
  icon: "fas fa-share-nodes",
  order: 90,

  render() {
    return `
      <div id="share-desktop" class="settings-category-pane">
        <style>${CSS}</style>
        <div class="settings-category-header">Share Desktop</div>
        <div class="sd-hero">
          <i class="fas fa-share-nodes"></i>
          <div>
            <b>Show off your setup</b>
            <span>Send this link. Anyone who opens it can try your theme, wallpaper and look in one click. Your files, accounts and history are never included.</span>
          </div>
        </div>
        <div class="settings-card" style="padding:16px;">
          <div class="sd-title">Your link</div>
          <div class="sd-link"><input id="share-link" type="text" readonly aria-label="Share link" /></div>
          <div class="sd-actions">
            <button id="share-copy" class="sd-btn primary">Copy link</button>
            <button id="share-native" class="sd-btn" style="display:none;">Share…</button>
            <button id="share-refresh" class="sd-btn">Update link</button>
          </div>
          <div class="sd-title" style="margin-top:18px;">Included in the link</div>
          <div id="share-included" class="sd-chips"></div>
          <div id="share-skipped" class="sd-note"></div>
        </div>
      </div>
    `;
  },

  bind(rootEl) {
    const link = rootEl.querySelector("#share-link");
    const inc = rootEl.querySelector("#share-included");
    const skip = rootEl.querySelector("#share-skipped");
    const copyBtn = rootEl.querySelector("#share-copy");
    const nativeBtn = rootEl.querySelector("#share-native");
    if (!link) return;
    let resetTimer = null;

    function refresh() {
      const { url, included, skipped } = buildShareUrl();
      link.value = url;
      inc.innerHTML = included.length
        ? included.map((l) => `<span class="sd-chip">${l}</span>`).join("")
        : `<span class="sd-note">Nothing customized yet. Change your theme or wallpaper first, then update the link.</span>`;
      skip.textContent = skipped.length
        ? "Not included: " + skipped.join("; ")
        : "";
    }

    async function copy() {
      try {
        await navigator.clipboard.writeText(link.value);
      } catch {
        link.select();
        document.execCommand("copy");
      }
      copyBtn.textContent = "Copied ✓";
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => (copyBtn.textContent = "Copy link"), 2000);
    }

    if (navigator.share) nativeBtn.style.display = "";
    const off = [
      bindEvent(copyBtn, "click", copy),
      bindEvent(rootEl.querySelector("#share-refresh"), "click", refresh),
      bindEvent(nativeBtn, "click", () =>
        navigator
          .share({ title: "My YukiOS desktop", url: link.value })
          .catch(() => {}),
      ),
      bindEvent(link, "focus", () => link.select()),
    ];
    refresh();
    return () => {
      clearTimeout(resetTimer);
      off.forEach((f) => typeof f === "function" && f());
    };
  },
};
