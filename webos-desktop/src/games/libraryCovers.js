import { $, $$, addClass, bindEvent, createElement } from "../shared/domUtils.js";

const selector = "img[data-library-cover]";
const coverObservers = new WeakMap();

export function mountLibraryCover(frame, source) {
  const fallback = createElement("span", {
    className: "steam-library-cover-fallback fas fa-gamepad",
    attributes: { "aria-hidden": "true" },
  });
  if (source && !/^(?:fa[bsr]?\s|papirus:)/i.test(source)) {
    const image = createElement("img", {
      className: "steam-library-cover",
      attributes: { alt: "", decoding: "async", "data-library-cover": source },
    });
    frame.prepend(fallback, image);
    return;
  }
  frame.prepend(fallback);
}

function requestCover(image, nativeLazy = false) {
  const source = image.dataset.libraryCover;
  if (!source || !image.isConnected) return;
  delete image.dataset.libraryCover;
  bindEvent(image, "load", () => addClass(image, "steam-library-cover-loaded"), {
    once: true,
  });
  bindEvent(image, "error", () => image.removeAttribute("src"), { once: true });
  if (nativeLazy) image.loading = "lazy";
  image.src = source;
}

function createCoverObserver(library) {
  const pending = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      if (!pending.has(target) || !isIntersecting || intersectionRatio <= 0)
        continue;
      stopObserving(target);
      requestCover(target);
    }
  }, { threshold: 0.01 });
  const mutations = new MutationObserver((records) => {
    if (!library.isConnected) {
      reset();
      return;
    }
    for (const { removedNodes } of records) {
      for (const node of removedNodes) {
        if (node.nodeType !== 1 || library.contains(node)) continue;
        if (pending.has(node)) stopObserving(node);
        for (const image of $$(selector, node)) {
          if (pending.has(image)) stopObserving(image);
        }
      }
    }
  });

  function reset() {
    observer.disconnect();
    pending.clear();
    mutations.disconnect();
    coverObservers.delete(library);
  }

  function stopObserving(image) {
    observer.unobserve(image);
    pending.delete(image);
    if (!pending.size) reset();
  }

  mutations.observe(library, { childList: true, subtree: true });
  for (let parent = library.parentElement; parent; parent = parent.parentElement) {
    mutations.observe(parent, { childList: true });
  }
  return (image) => {
    pending.add(image);
    observer.observe(image);
  };
}

export function observeLibraryCover(card) {
  const image = $(selector, card);
  if (!image) return;
  const library = card.closest(".steam-library-page");
  if (!library || typeof IntersectionObserver !== "function") {
    requestCover(image, true);
    return;
  }
  if (!coverObservers.has(library)) {
    coverObservers.set(library, createCoverObserver(library));
  }
  coverObservers.get(library)(image);
}
