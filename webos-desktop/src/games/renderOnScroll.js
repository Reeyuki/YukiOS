import { createElement } from "../shared/domUtils.js";
import { catalogRenderBudget } from "../shared/performanceProfile.js";

export function renderOnScroll(
  host,
  key,
  items,
  createNode,
  { batch, root, onAppend },
) {
  const initial = catalogRenderBudget(batch);
  if (host.renderKey === key && host.renderBatch === initial.count) return;
  host.renderKey = key;
  host.renderBatch = initial.count;
  host.renderObserver?.disconnect();
  host.innerHTML = "";
  const sentinel = createElement("div");
  sentinel.className = "render-sentinel";
  host.appendChild(sentinel);
  let rendered = 0;
  const renderUpTo = (end) => {
    const nodes = items.slice(rendered, end).map(createNode);
    rendered += nodes.length;
    sentinel.before(...nodes);
    onAppend(host);
    if (rendered >= items.length) {
      observer.disconnect();
      sentinel.remove();
    }
  };
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      renderUpTo(rendered + catalogRenderBudget(batch).count);
      if (rendered < items.length) {
        observer.unobserve(sentinel);
        observer.observe(sentinel);
      }
    },
    { root, rootMargin: initial.margin },
  );
  host.renderObserver = observer;
  host.renderThrough = (index) => {
    if (index >= rendered) renderUpTo(index + 1);
  };
  renderUpTo(initial.count);
  if (rendered < items.length) observer.observe(sentinel);
}
