import { bindEvent, createElement, setHTML } from "../shared/domUtils.js";
import { catalogRenderBudget } from "../shared/performanceProfile.js";

export function renderOnScroll(
  host,
  key,
  items,
  createNode,
  { batch, root, onAppend, deferInitial = false, keyboardPaging = false },
) {
  const initial = catalogRenderBudget(batch);
  if (host.renderKey === key && host.renderBatch === initial.count) return;
  host.renderKey = key;
  host.renderBatch = initial.count;
  host.renderObserver?.disconnect();
  setHTML(host, "");
  const canObserve = typeof IntersectionObserver === "function";
  const sentinel = createElement("div", {
    className: keyboardPaging && !canObserve
      ? "render-sentinel steam-grid-sentinel-manual"
      : "render-sentinel",
  });
  host.appendChild(sentinel);
  let rendered = 0;
  const renderUpTo = (end) => {
    const nodes = items.slice(rendered, end).map(createNode);
    rendered += nodes.length;
    sentinel.before(...nodes);
    for (const node of nodes) onAppend(node);
    if (rendered >= items.length) {
      observer?.disconnect();
      sentinel.remove();
    }
    return nodes;
  };
  const observeSentinel = () => {
    observer?.unobserve(sentinel);
    if (rendered < items.length) observer?.observe(sentinel);
  };
  const renderBatch = () => {
    const nodes = renderUpTo(rendered + catalogRenderBudget(batch).count);
    observeSentinel();
    return nodes;
  };
  const observer = canObserve ? new IntersectionObserver(
    (entries) => {
      if (host.renderObserver !== observer || !host.isConnected) {
        observer.disconnect();
        return;
      }
      if (!sentinel.matches(":focus-within") && entries.some((entry) => entry.isIntersecting)) {
        renderBatch();
      }
    },
    { root, rootMargin: deferInitial ? "96px" : initial.margin },
  ) : null;
  host.renderObserver = observer;
  host.renderThrough = (index) => {
    if (index >= rendered) renderUpTo(index + 1);
  };
  if (keyboardPaging && items.length) {
    const more = createElement("button", {
      className: canObserve ? "steam-grid-more steam-grid-more-auto" : "steam-grid-more",
      text: "Load more games",
      attributes: { type: "button" },
    });
    bindEvent(more, "click", () => renderBatch()[0]?.focus());
    bindEvent(more, "blur", () => {
      if (sentinel.isConnected) observeSentinel();
    });
    sentinel.appendChild(more);
  }
  if (!canObserve && !keyboardPaging) {
    renderUpTo(items.length);
  } else if (!deferInitial || !canObserve || !items.length) {
    renderBatch();
  } else {
    observeSentinel();
  }
}
