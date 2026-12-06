import { os } from "../os/index.js";
import { createElement } from "../shared/domUtils.js";
import { isOnline, onConnectivityChange } from "./offlineStatus.js";

export function initOfflineIndicator() {
  const pill = createElement("div", {
    className: "offline-indicator",
    html: `<i class="fas fa-plane"></i><span>Offline</span>`,
  });
  pill.setAttribute("role", "status");
  pill.hidden = isOnline();
  document.body.appendChild(pill);

  onConnectivityChange((online) => {
    pill.hidden = online;
    os.notify.send(
      "Network",
      online
        ? "Back online."
        : "You are offline. Downloaded apps and cached content still work.",
      {
        type: online ? "success" : "warning",
        duration: 4000,
        icon: online ? "fas fa-wifi" : "fas fa-plane",
      },
    );
  });
}
