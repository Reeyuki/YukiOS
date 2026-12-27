import "./liteMotion.css";

const BLINK_MS = 1200;
const LOW_POWER_MODES = ["potato", "performance"];

function isLowEnd() {
  return (
    Number(navigator.hardwareConcurrency || 8) <= 4 ||
    LOW_POWER_MODES.includes(document.documentElement.dataset.performance)
  );
}

export function mountLiteMotion() {
  const root = document.documentElement;
  let motion = false;
  let timer = null;
  const blink = () => {
    if (!document.hidden)
      root.dataset.xmasBlink = root.dataset.xmasBlink === "1" ? "0" : "1";
  };
  const refresh = () => {
    const lite = isLowEnd();
    root.toggleAttribute("data-xmas-lite", lite);
    clearInterval(timer);
    timer = lite && motion ? setInterval(blink, BLINK_MS) : null;
  };
  const observer = new MutationObserver(refresh);
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-performance"],
  });
  refresh();
  return {
    setMotion(enabled) {
      motion = enabled;
      refresh();
    },
    destroy() {
      observer.disconnect();
      clearInterval(timer);
      delete root.dataset.xmasBlink;
      root.removeAttribute("data-xmas-lite");
    },
  };
}
