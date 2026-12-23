/**
 * Полноэкранный горизонтальный просмотр SVG-схем с реестром типов.
 * Автоматически префиксует SVG ID (`fs-`), чтобы исключить конфликт url(#id).
 */
const HANDLERS = {};
let isOpen = false;
let activeKind = null;
let onBeforeOpen = null;

function prefixSvgIds(markup, prefix) {
  return markup
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}${id})`);
}

export function registerFullscreenKind(kind, handler) {
  HANDLERS[kind] = handler;
}

export function setBeforeFullscreenOpen(fn) {
  onBeforeOpen = fn;
}

function populate(kind) {
  const handler = HANDLERS[kind];
  const fsSvg = document.getElementById("diagram-fs-svg");
  const titleEl = document.getElementById("diagram-fs-title");
  if (!handler || !fsSvg || !titleEl) return false;

  const ok = handler.render(fsSvg);
  if (!ok) return false;
  fsSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  fsSvg.innerHTML = prefixSvgIds(fsSvg.innerHTML, "fs-");
  titleEl.textContent = handler.getTitle ? handler.getTitle() : "Схема";
  return true;
}

export function openFullscreen(kind) {
  if (!populate(kind)) return;
  if (onBeforeOpen) onBeforeOpen();
  activeKind = kind;
  isOpen = true;
  document.getElementById("diagram-fullscreen").hidden = false;
  document.body.classList.add("diagram-fs-open");
}

export function closeFullscreen() {
  if (!isOpen) return;
  isOpen = false;
  activeKind = null;
  document.getElementById("diagram-fullscreen").hidden = true;
  document.body.classList.remove("diagram-fs-open");
  const fsSvg = document.getElementById("diagram-fs-svg");
  if (fsSvg) fsSvg.innerHTML = "";
}

export function isFullscreenOpen() {
  return isOpen;
}

export function bindFullscreenTrigger(elementId, kind) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.addEventListener("click", () => openFullscreen(kind));
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFullscreen(kind);
    }
  });
}

export function initFullscreenEvents() {
  const closeBtn = document.getElementById("btn-diagram-fs-close");
  if (closeBtn) closeBtn.addEventListener("click", closeFullscreen);
}
