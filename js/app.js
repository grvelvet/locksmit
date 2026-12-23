/**
 * Точка входа мультисправочника: переключатель модулей («Посадки» / «Шероховатость»),
 * таблица, контекстная справка, тема и сохранение состояния.
 */
window.GOST = window.GOST || {};

GOST.app = (function () {
  const { loadTheme, applyTheme, loadState, saveState, positionPopover } = GOST.ui;
  const calcUI = GOST.calcUI;
  const tableUI = GOST.tableUI;
  const roughUI = GOST.roughnessUI;

  const MODULES = {
    fits: {
      label: "Посадки",
      badge: "ГОСТ 25347-82",
      title: "ГОСТ 25347-82 — Допуски и посадки"
    },
    roughness: {
      label: "Шероховатость",
      badge: "ГОСТ 2789-73",
      title: "ГОСТ 2789-73 — Шероховатость (Ra / Rz)"
    }
  };

  let moduleMenuOpen = false;

  function updateAll() {
    calcUI.updateCalculator();
    tableUI.renderReferenceTable();
    roughUI.updateRoughness();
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
    calcUI.closePicker();
    roughUI.closeSeriesPicker();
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

  function setModule(mod, skipSave) {
    const key = MODULES[mod] ? mod : "fits";
    const meta = MODULES[key];
    calcUI.closePicker();
    roughUI.closeSeriesPicker();
    closeModuleMenu();
    if (GOST.state.tableOpen) tableUI.setTableOpen(false);
    if (GOST.state.legendOpen) setLegendOpen(false);

    GOST.state.module = key;
    document.body.dataset.module = key;
    document.getElementById("brand-badge").textContent = meta.badge;
    document.getElementById("module-btn-label").textContent = meta.label;
    document.title = meta.title;

    if (key === "roughness") {
      roughUI.syncInputFromState();
      roughUI.updateRoughness();
    } else {
      calcUI.updateCalculator();
    }
    window.scrollTo(0, 0);
    if (!skipSave) saveState();
  }

  function setLegendOpen(open) {
    const next = Boolean(open);
    if (next) {
      calcUI.closePicker();
      roughUI.closeSeriesPicker();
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
      calcUI.closePicker();
      roughUI.closeSeriesPicker();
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
      } else if (moduleMenuOpen) {
        closeModuleMenu();
      } else if (calcUI.isPickerOpen()) {
        calcUI.closePicker();
      } else if (roughUI.isSeriesPickerOpen()) {
        roughUI.closeSeriesPicker();
      } else if (GOST.state.legendOpen) {
        setLegendOpen(false);
      } else if (GOST.state.tableOpen) {
        tableUI.setTableOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      repositionModuleMenu();
      calcUI.repositionPicker();
      roughUI.handleResize();
    });

    document.getElementById("btn-theme").addEventListener("click", () => {
      const next = GOST.state.theme === "light" ? "dark" : "light";
      applyTheme(next);
      calcUI.updateCalculator();
      roughUI.updateRoughness();
    });
  }

  function init() {
    applyTheme(loadTheme());
    loadState();
    document.getElementById("input-diam").value = GOST.state.diameter;

    initHeaderActions();
    calcUI.renderFieldControls();
    calcUI.bindEvents(() => updateAll());
    tableUI.bindEvents(
      () => updateAll(),
      () => saveState()
    );
    roughUI.bindEvents(() => saveState());
    roughUI.syncInputFromState();

    updateAll();
    setModule(GOST.state.module, true);
  }

  init();

  return {
    setModule,
    setLegendOpen,
    closeModuleMenu
  };
})();
