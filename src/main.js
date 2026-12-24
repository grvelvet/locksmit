/**
 * Точка входа Vite + Vanilla ES-модули.
 * Монтирует шаблоны модулей, регистрирует разделы и управляет общим UI (меню, справка, тема, Esc, fullscreen).
 */
import "./styles/base.css";
import "./modules/fits/calculator.css";
import "./modules/fits/table.css";
import "./styles/legend.css";
import "./modules/roughness/style.css";
import "./modules/grades/style.css";
import "./styles/responsive.css";

import { state, loadTheme, applyTheme, loadState, saveState } from "./core/state.js";
import { positionPopover } from "./core/popover.js";
import {
  registerModule,
  getModule,
  getModules,
  closeAllModuleOverlays,
  renderModuleMenuList
} from "./core/registry.js";
import {
  registerFullscreenKind,
  setBeforeFullscreenOpen,
  closeFullscreen,
  isFullscreenOpen,
  bindFullscreenTrigger,
  initFullscreenEvents
} from "./core/fullscreen.js";

import { fitsMainHTML, fitsTableHTML, fitsLegendHTML, fitsPopoverHTML } from "./modules/fits/template.js";
import * as calcUI from "./modules/fits/ui.js";
import * as tableUI from "./modules/fits/table.js";

import { roughnessMainHTML, roughnessLegendHTML, roughnessPopoverHTML } from "./modules/roughness/template.js";
import * as roughData from "./modules/roughness/data.js";
import * as roughUI from "./modules/roughness/ui.js";

import { gradesMainHTML, gradesLegendHTML, gradesPopoverHTML } from "./modules/grades/template.js";
import * as gradesUI from "./modules/grades/ui.js";

let moduleMenuOpen = false;

function mountTemplates() {
  const mainEl = document.getElementById("app-main");
  const legendSlot = document.getElementById("legend-slot");
  const overlaysRoot = document.getElementById("overlays-root");
  const bandLegend = document.getElementById("band-legend");

  const mainFragment = [fitsMainHTML, roughnessMainHTML, gradesMainHTML, fitsTableHTML].join("\n");
  bandLegend.insertAdjacentHTML("beforebegin", mainFragment);
  legendSlot.innerHTML = [fitsLegendHTML, roughnessLegendHTML, gradesLegendHTML].join("\n");
  overlaysRoot.innerHTML = [roughnessPopoverHTML, gradesPopoverHTML, fitsPopoverHTML].join("\n");
  // Keep reference to mainEl used cleanly if needed in future
  void mainEl;
}

function closeModuleMenu() {
  if (!moduleMenuOpen) return;
  moduleMenuOpen = false;
  document.getElementById("picker-backdrop").hidden = true;
  document.getElementById("module-popover").hidden = true;
  document.getElementById("btn-module-switcher").setAttribute("aria-expanded", "false");
}

function repositionModuleMenu() {
  if (!moduleMenuOpen) return;
  positionPopover(document.getElementById("module-popover"), document.getElementById("btn-module-switcher"), 300);
}

function openModuleMenu() {
  if (moduleMenuOpen) {
    closeModuleMenu();
    return;
  }
  closeAllModuleOverlays();
  moduleMenuOpen = true;
  const pop = document.getElementById("module-popover");
  renderModuleMenuList(document.getElementById("module-list"), state.module);
  document.getElementById("btn-module-switcher").setAttribute("aria-expanded", "true");
  document.getElementById("picker-backdrop").hidden = false;
  pop.hidden = false;
  repositionModuleMenu();
}

function syncModuleVisibility(activeId, meta) {
  document.querySelectorAll("[data-module-panel]").forEach((el) => {
    el.classList.toggle("is-module-active", el.dataset.modulePanel === activeId);
  });
  document.querySelectorAll("[data-module-legend]").forEach((el) => {
    el.classList.toggle("is-module-active", el.dataset.moduleLegend === activeId);
  });
  const tableBtn = document.getElementById("btn-table-toggle");
  if (tableBtn) {
    tableBtn.hidden = !meta.hasTable;
  }
}

function setLegendOpen(open) {
  const next = Boolean(open);
  if (next) {
    closeAllModuleOverlays();
    closeModuleMenu();
    if (state.tableOpen) tableUI.setTableOpen(false);
  }
  state.legendOpen = next;
  document.body.classList.toggle("view-legend", next);
  const btn = document.getElementById("btn-legend-toggle");
  if (btn) {
    btn.classList.toggle("btn-active", next);
    btn.setAttribute("aria-pressed", String(next));
  }
  if (next) window.scrollTo(0, 0);
}

function setModule(modId, skipSave) {
  const key = getModule(modId) ? modId : "fits";
  const meta = getModule(key);
  if (!meta) return;

  closeAllModuleOverlays();
  closeModuleMenu();
  if (state.tableOpen) tableUI.setTableOpen(false);
  if (state.legendOpen) setLegendOpen(false);

  state.module = key;
  document.body.dataset.module = key;
  document.getElementById("brand-badge").textContent = meta.badge;
  document.getElementById("module-btn-label").textContent = meta.label;
  document.title = meta.title;
  syncModuleVisibility(key, meta);

  if (meta.onActivate) meta.onActivate();
  window.scrollTo(0, 0);
  if (!skipSave) saveState();
}

function updateAll() {
  getModules().forEach((mod) => {
    if (mod.onUpdate) mod.onUpdate();
  });
  saveState();
}

function registerAllModules() {
  registerModule({
    id: "fits",
    label: "Посадки",
    menuTitle: "Допуски и посадки",
    menuSub: "ГОСТ 25347-82 · отверстие / вал",
    badge: "ГОСТ 25347-82",
    title: "ГОСТ 25347-82 — Допуски и посадки",
    hasTable: true,
    onActivate: () => calcUI.updateCalculator(),
    onUpdate: () => {
      calcUI.updateCalculator();
      tableUI.renderReferenceTable();
    },
    onTheme: () => calcUI.updateCalculator(),
    onResize: () => calcUI.repositionPicker(),
    closeOverlays: () => calcUI.closePicker(),
    handleEscape: () => {
      if (!calcUI.isPickerOpen()) return false;
      calcUI.closePicker();
      return true;
    }
  });

  registerModule({
    id: "roughness",
    label: "Шероховатость",
    menuTitle: "Шероховатость",
    menuSub: "ГОСТ 2789-73 · Ra / Rz и профиль",
    badge: "ГОСТ 2789-73",
    title: "ГОСТ 2789-73 — Шероховатость (Ra / Rz)",
    hasTable: false,
    onActivate: () => {
      roughUI.syncInputFromState();
      roughUI.updateRoughness();
    },
    onUpdate: () => roughUI.updateRoughness(),
    onTheme: () => roughUI.updateRoughness(),
    onResize: () => roughUI.handleResize(),
    closeOverlays: () => roughUI.closeSeriesPicker(),
    handleEscape: () => {
      if (!roughUI.isSeriesPickerOpen()) return false;
      roughUI.closeSeriesPicker();
      return true;
    }
  });

  registerModule({
    id: "grades",
    label: "Квалитеты",
    menuTitle: "Квалитеты",
    menuSub: "ГОСТ 25346-89 · IT1–IT18 и обработка",
    badge: "ГОСТ 25346-89",
    title: "ГОСТ 25346-89 — Квалитеты (IT1–IT18)",
    hasTable: false,
    onActivate: () => {
      gradesUI.syncInputFromState();
      gradesUI.updateGrades();
    },
    onUpdate: () => gradesUI.updateGrades(),
    onTheme: () => gradesUI.updateGrades(),
    onResize: () => gradesUI.repositionPicker(),
    closeOverlays: () => gradesUI.closePicker(),
    handleEscape: () => {
      if (!gradesUI.isPickerOpen()) return false;
      gradesUI.closePicker();
      return true;
    }
  });
}

function registerFullscreenHandlers() {
  setBeforeFullscreenOpen(() => {
    closeAllModuleOverlays();
    closeModuleMenu();
  });

  registerFullscreenKind("fit", {
    render(fsSvg) {
      const src = document.getElementById("fit-svg");
      if (!src || !src.innerHTML.trim()) return false;
      fsSvg.setAttribute("viewBox", src.getAttribute("viewBox") || "0 0 460 196");
      fsSvg.innerHTML = src.innerHTML;
      return true;
    },
    getTitle() {
      const banner = document.getElementById("fit-banner");
      const status = banner ? banner.textContent.trim() : "";
      return `Ø${state.diameter} ${state.hole}/${state.shaft}${status ? " · " + status : ""}`;
    }
  });

  registerFullscreenKind("rough", {
    render: (fsSvg) => roughUI.renderWideProfileInto(fsSvg),
    getTitle() {
      const pair = roughData.computePair(state.roughParam, state.roughValue);
      if (!pair) return "Шероховатость · ГОСТ 2789-73";
      return `Ra ${state.roughParam === "rz" ? "≈ " : ""}${roughData.fmtRoughUm(pair.ra)} · Rz ${state.roughParam === "ra" ? "≈ " : ""}${roughData.fmtRoughUm(pair.rz)} мкм`;
    }
  });

  registerFullscreenKind("grade", {
    render: (fsSvg) => gradesUI.renderWideChartInto(fsSvg),
    getTitle: () => `Квалитеты IT1–IT18 · Ø${state.gradeDiam} мм · IT${state.gradeIt}`
  });

  bindFullscreenTrigger("fit-svg-box", "fit");
  bindFullscreenTrigger("rough-svg-box", "rough");
  bindFullscreenTrigger("btn-grades-expand", "grade");
  initFullscreenEvents();
}

function initHeaderActions() {
  document.getElementById("btn-module-switcher").addEventListener("click", openModuleMenu);
  document.getElementById("btn-module-close").addEventListener("click", closeModuleMenu);

  document.getElementById("module-popover").addEventListener("click", (e) => {
    const btn = e.target.closest(".module-option[data-module]");
    if (!btn) return;
    setModule(btn.dataset.module);
  });

  document.getElementById("picker-backdrop").addEventListener("click", () => {
    closeModuleMenu();
    closeAllModuleOverlays();
  });

  document.getElementById("btn-legend-toggle").addEventListener("click", () => {
    setLegendOpen(!state.legendOpen);
  });

  document.getElementById("btn-legend-close").addEventListener("click", () => {
    setLegendOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (isFullscreenOpen()) {
      closeFullscreen();
      return;
    }
    if (moduleMenuOpen) {
      closeModuleMenu();
      return;
    }
    const handled = getModules().some((mod) => mod.handleEscape && mod.handleEscape());
    if (handled) return;
    if (state.legendOpen) {
      setLegendOpen(false);
    } else if (state.tableOpen) {
      tableUI.setTableOpen(false);
    }
  });

  window.addEventListener("resize", () => {
    repositionModuleMenu();
    getModules().forEach((mod) => {
      if (mod.onResize) mod.onResize();
    });
  });

  document.getElementById("btn-theme").addEventListener("click", () => {
    const next = state.theme === "light" ? "dark" : "light";
    applyTheme(next);
    getModules().forEach((mod) => {
      if (mod.onTheme) mod.onTheme();
    });
  });
}

function init() {
  applyTheme(loadTheme());
  loadState();

  mountTemplates();
  registerAllModules();
  renderModuleMenuList(document.getElementById("module-list"), state.module);

  calcUI.setOnBeforeOpenFitsPicker(() => {
    closeAllModuleOverlays();
    closeModuleMenu();
  });
  tableUI.setOnBeforeOpenTable(() => {
    closeAllModuleOverlays();
    closeModuleMenu();
    if (state.legendOpen) setLegendOpen(false);
  });
  roughUI.setOnBeforeOpenRoughPicker(() => {
    closeAllModuleOverlays();
    closeModuleMenu();
  });
  gradesUI.setGradesCallbacks({
    beforeOpenPicker: () => {
      closeAllModuleOverlays();
      closeModuleMenu();
    },
    jumpToModule: (id) => setModule(id)
  });

  document.getElementById("input-diam").value = state.diameter;

  initHeaderActions();
  registerFullscreenHandlers();

  calcUI.renderFieldControls();
  calcUI.bindEvents(() => updateAll());
  tableUI.bindEvents(
    () => updateAll(),
    () => saveState()
  );
  roughUI.bindEvents(() => saveState());
  roughUI.syncInputFromState();
  gradesUI.bindEvents(() => saveState());
  gradesUI.syncInputFromState();

  updateAll();
  setModule(state.module, true);
}

init();
