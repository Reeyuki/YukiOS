const PERFORMANCE_PREFERENCES = new Set([
  "auto",
  "high",
  "balanced",
  "potato",
  "performance",
]);

const LOW_CORE_COUNT = 4;
const LOW_MEMORY_GB = 4;
const VERY_LOW_MEMORY_GB = 2;
const POTATO_BATCH_RATIO = 0.5;
const POTATO_SCROLL_MARGIN = "96px";
const STANDARD_SCROLL_MARGIN = "400px";

export function validPerformancePreference(value) {
  return PERFORMANCE_PREFERENCES.has(value);
}

export function prefersPotatoDevice(device = {}) {
  const cores = Number(device.hardwareConcurrency);
  const memory = Number(device.deviceMemory);
  const lowCpu = cores > 0 && cores <= LOW_CORE_COUNT;
  const lowMemory = memory > 0 && memory <= LOW_MEMORY_GB;
  const chromeOs =
    /\bCrOS\b/i.test(device.userAgent || "") ||
    /Chrome\s*OS/i.test(device.userAgentData?.platform || "");

  return (
    (memory > 0 && memory <= VERY_LOW_MEMORY_GB) ||
    (lowCpu && lowMemory) ||
    (chromeOs && (lowCpu || lowMemory))
  );
}

export function resolvePerformanceMode(preference, weakDevice, batterySaver) {
  const mode =
    preference === "auto" ? (weakDevice ? "potato" : "balanced") : preference;
  return batterySaver && mode !== "performance" ? "potato" : mode;
}

export function isPotatoMode(root = globalThis.document?.documentElement) {
  return root?.dataset.performance === "potato";
}

export function catalogRenderBudget(batch, potato = isPotatoMode()) {
  return {
    count: potato ? Math.max(1, Math.ceil(batch * POTATO_BATCH_RATIO)) : batch,
    margin: potato ? POTATO_SCROLL_MARGIN : STANDARD_SCROLL_MARGIN,
  };
}
