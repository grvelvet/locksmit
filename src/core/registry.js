/**
 * Декларативный реестр модулей мультисправочника.
 * Каждый модуль сам описывает заголовок, бейдж, подпись для меню и колбэки жизненного цикла.
 */
const MODULES = {};

export function registerModule(def) {
  if (!def || typeof def.id !== "string" || !def.id.trim()) return false;
  const id = def.id.trim();
  MODULES[id] = {
    id,
    label: def.label || id,
    menuTitle: def.menuTitle || def.label || id,
    menuSub: def.menuSub || def.badge || "",
    badge: def.badge || "",
    title: def.title || def.label || id,
    hasTable: Boolean(def.hasTable),
    onActivate: typeof def.onActivate === "function" ? def.onActivate : null,
    onUpdate: typeof def.onUpdate === "function" ? def.onUpdate : null,
    onTheme: typeof def.onTheme === "function" ? def.onTheme : null,
    onResize: typeof def.onResize === "function" ? def.onResize : null,
    closeOverlays: typeof def.closeOverlays === "function" ? def.closeOverlays : null,
    handleEscape: typeof def.handleEscape === "function" ? def.handleEscape : null
  };
  return true;
}

export function getModule(id) {
  return MODULES[id] || null;
}

export function getModules() {
  return Object.values(MODULES);
}

export function closeAllModuleOverlays() {
  getModules().forEach((mod) => {
    if (mod.closeOverlays) mod.closeOverlays();
  });
}

export function renderModuleMenuList(containerEl, activeId) {
  if (!containerEl) return;
  containerEl.innerHTML = getModules().map((mod) => `
    <button type="button" class="module-option${mod.id === activeId ? " active" : ""}" role="menuitem" data-module="${mod.id}">
      <span class="module-opt-title">${mod.menuTitle}</span>
      <span class="module-opt-sub">${mod.menuSub}</span>
    </button>
  `).join("");
}
