/**
 * Точка входа мультисправочника: реестр модулей, переключатель разделов,
 * таблица, контекстная справка, тема и сохранение состояния.
 */
window.GOST = window.GOST || {};

GOST.app = (function () {
  const { loadTheme, applyTheme, loadState, saveState, positionPopover } = GOST.ui;
  const calcUI = GOST.calcUI;
  const tableUI = GOST.tableUI;
  const roughUI = GOST.roughnessUI;
  const gradesUI = GOST.gradesUI;

  const MODULES = {};
  let moduleMenuOpen = false;

  function registerModule(def) {
    if (!def || typeof def.id !== "string" || !def.id.trim()) return false;
    const id = def.id.trim();
    MODULES[id] = {
      id,
      label: def.label || id,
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

  function getModules() {
    return Object.values(MODULES);
  }

  function closeAllModuleOverlays() {
    getModules().forEach((mod) => {
      if (mod.closeOverlays) mod.closeOverlays();
    });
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

  function updateAll() {
    getModules().forEach((mod) => {
      if (mod.onUpdate) mod.onUpdate();
    });
    saveState();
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
    pop.querySelectorAll(".module-option").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.module === GOST.state.module);
    });
    document.getElementById("btn-module-switcher").setAttribute("aria-expanded", "true");
    document.getElementById("picker-backdrop").hidden = false;
    pop.hidden = false;
    repositionModuleMenu();
  }

  function setModule(modId, skipSave) {
    const key = MODULES[modId] ? modId : "fits";
    const meta = MODULES[key];
    if (!meta) return;

    closeAllModuleOverlays();
    closeModuleMenu();
    if (GOST.state.tableOpen) tableUI.setTableOpen(false);
    if (GOST.state.legendOpen) setLegendOpen(false);

    GOST.state.module = key;
    document.body.dataset.module = key;
    document.getElementById("brand-badge").textContent = meta.badge;
    document.getElementById("module-btn-label").textContent = meta.label;
    document.title = meta.title;
    syncModuleVisibility(key, meta);

    if (meta.onActivate) meta.onActivate();
    window.scrollTo(0, 0);
    if (!skipSave) saveState();
  }

  function setLegendOpen(open) {
    const next = Boolean(open);
    if (next) {
      closeAllModuleOverlays();
      closeModuleMenu();
      if (GOST.state.tableOpen) tableUI.setTableOpen(false);
    }
    GOST.state.legendOpen = next;
    document.body.classList.toggle("view-legend", next);
    const btn = document.getElementById("btn-legend-toggle");
    if (btn) {
      btn.classList.toggle("btn-active", next);
      btn.setAttribute("aria-pressed", String(next));
    }
    if (next) window.scrollTo(0, 0);
  }

  function registerBuiltinModules() {
    registerModule({
      id: "fits",
      label: "Посадки",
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
      setLegendOpen(!GOST.state.legendOpen);
    });

    document.getElementById("btn-legend-close").addEventListener("click", () => {
      setLegendOpen(false);
    });

    // Единый диспетчер клавиши Esc с явным приоритетом оверлеев
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (GOST.fullscreen && GOST.fullscreen.isOpen()) {
        GOST.fullscreen.close();
        return;
      }
      if (moduleMenuOpen) {
        closeModuleMenu();
        return;
      }
      const handledByModule = getModules().some((mod) => mod.handleEscape && mod.handleEscape());
      if (handledByModule) return;
      if (GOST.state.legendOpen) {
        setLegendOpen(false);
      } else if (GOST.state.tableOpen) {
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
      const next = GOST.state.theme === "light" ? "dark" : "light";
      applyTheme(next);
      getModules().forEach((mod) => {
        if (mod.onTheme) mod.onTheme();
      });
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const isSecureLocal =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecureLocal) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Игнорируем сбой регистрации в ограниченных окружениях
      });
    });
  }

  function init() {
    applyTheme(loadTheme());
    loadState();
    document.getElementById("input-diam").value = GOST.state.diameter;

    registerBuiltinModules();
    initHeaderActions();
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
    setModule(GOST.state.module, true);
    registerServiceWorker();
  }

  init();

  return {
    registerModule,
    getModules,
    setModule,
    setLegendOpen,
    closeModuleMenu
  };
})();
