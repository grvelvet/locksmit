/**
 * Единое состояние приложения, сохранение последних параметров и тема.
 */
window.GOST = window.GOST || {};

GOST.state = {
  module: "fits", // 'fits' | 'roughness'
  diameter: 40,
  hole: "H7",
  shaft: "k6",
  tableMode: "common-holes", // 'common-holes' | 'common-shafts' | 'all-holes' | 'all-shafts'
  tableOpen: false,
  legendOpen: false,
  roughParam: "ra", // 'ra' | 'rz'
  roughValue: 1.6,
  gradeDiam: 40,
  gradeIt: 7,
  theme: "light"
};

GOST.ui = (function () {
  const { ALL_HOLES, ALL_SHAFTS } = GOST.data;
  const { DIAM_MIN, DIAM_MAX, ROUGH_MAX } = GOST.LIMITS;
  const { MOBILE_MAX_W, LANDSCAPE_MAX_H } = GOST.BREAKPOINTS;
  const VALID_TABLE_MODES = ["common-holes", "common-shafts", "all-holes", "all-shafts"];
  const STORAGE_KEY = "gost-25347-state";

  function isMobilePortrait() {
    return window.innerWidth <= MOBILE_MAX_W && window.innerHeight > LANDSCAPE_MAX_H;
  }

  function positionPopover(pop, triggerEl, maxW) {
    if (!pop || !triggerEl) return;
    if (window.innerWidth <= MOBILE_MAX_W || window.innerHeight <= LANDSCAPE_MAX_H) {
      pop.style.removeProperty("--pop-left");
      pop.style.removeProperty("--pop-top");
      return;
    }
    const rect = triggerEl.getBoundingClientRect();
    const popW = Math.min(maxW || 360, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 12));
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const top = spaceBelow >= 240
      ? rect.bottom + 6
      : Math.max(12, rect.top - Math.min(400, rect.top - 12) - 6);
    pop.style.setProperty("--pop-left", `${left}px`);
    pop.style.setProperty("--pop-top", `${top}px`);
  }

  function loadTheme() {
    try {
      return localStorage.getItem("gost-theme") === "dark" ? "dark" : "light";
    } catch (_) {
      return "light";
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem("gost-theme", theme);
    } catch (_) {
      // В некоторых браузерах localStorage ограничен на file://
    }
  }

  function applyTheme(theme) {
    GOST.state.theme = theme === "dark" ? "dark" : "light";
    if (GOST.state.theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    saveTheme(GOST.state.theme);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.diameter === "number" && saved.diameter >= DIAM_MIN && saved.diameter <= DIAM_MAX) {
        GOST.state.diameter = saved.diameter;
      }
      if (typeof saved.hole === "string" && ALL_HOLES.includes(saved.hole)) {
        GOST.state.hole = saved.hole;
      }
      if (typeof saved.shaft === "string" && ALL_SHAFTS.includes(saved.shaft)) {
        GOST.state.shaft = saved.shaft;
      }
      if (typeof saved.tableMode === "string" && VALID_TABLE_MODES.includes(saved.tableMode)) {
        GOST.state.tableMode = saved.tableMode;
      }
      if (typeof saved.module === "string" && saved.module.trim()) {
        GOST.state.module = saved.module.trim();
      }
      if (saved.roughParam === "ra" || saved.roughParam === "rz") {
        GOST.state.roughParam = saved.roughParam;
      }
      if (typeof saved.roughValue === "number" && Number.isFinite(saved.roughValue) && saved.roughValue > 0 && saved.roughValue <= ROUGH_MAX) {
        GOST.state.roughValue = saved.roughValue;
      }
      if (typeof saved.gradeDiam === "number" && saved.gradeDiam >= DIAM_MIN && saved.gradeDiam <= DIAM_MAX) {
        GOST.state.gradeDiam = saved.gradeDiam;
      }
      if (typeof saved.gradeIt === "number" && Number.isInteger(saved.gradeIt) && saved.gradeIt >= 1 && saved.gradeIt <= 18) {
        GOST.state.gradeIt = saved.gradeIt;
      }
    } catch (_) {
      // Игнорируем недоступный или повреждённый localStorage
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        module: GOST.state.module,
        diameter: GOST.state.diameter,
        hole: GOST.state.hole,
        shaft: GOST.state.shaft,
        tableMode: GOST.state.tableMode,
        roughParam: GOST.state.roughParam,
        roughValue: GOST.state.roughValue,
        gradeDiam: GOST.state.gradeDiam,
        gradeIt: GOST.state.gradeIt
      }));
    } catch (_) {
      // Игнорируем ограничения localStorage на file://
    }
  }

  return {
    loadTheme,
    applyTheme,
    loadState,
    saveState,
    isMobilePortrait,
    positionPopover
  };
})();
