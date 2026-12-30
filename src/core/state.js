import { LIMITS, BREAKPOINTS } from "./constants.js";
import { ALL_HOLES, ALL_SHAFTS } from "../modules/fits/data.js";

const VALID_TABLE_MODES = ["common-holes", "common-shafts", "all-holes", "all-shafts"];
const STORAGE_KEY = "gost-25347-state";
const THEME_KEY = "gost-theme";

export const state = {
  module: "fits",
  diameter: 40,
  hole: "H7",
  shaft: "k6",
  tableMode: "common-holes",
  tableOpen: false,
  legendOpen: false,
  roughParam: "ra",
  roughValue: 1.6,
  gradeDiam: 40,
  gradeIt: 7,
  theme: "light"
};

export function isMobilePortrait() {
  return window.innerWidth <= BREAKPOINTS.MOBILE_MAX_W && window.innerHeight > BREAKPOINTS.LANDSCAPE_MAX_H;
}

export function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch (_) {
    return "light";
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) {
    // Игнорируем ограничения localStorage
  }
}

export function applyTheme(theme) {
  state.theme = theme === "dark" ? "dark" : "light";
  const themeColor = state.theme === "dark" ? "#0f1115" : "#eceff4";
  if (state.theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((meta) => {
    meta.removeAttribute("media");
    meta.setAttribute("content", themeColor);
  });
  saveTheme(state.theme);
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.diameter === "number" && saved.diameter >= LIMITS.DIAM_MIN && saved.diameter <= LIMITS.DIAM_MAX) {
      state.diameter = saved.diameter;
    }
    if (typeof saved.hole === "string" && ALL_HOLES.includes(saved.hole)) {
      state.hole = saved.hole;
    }
    if (typeof saved.shaft === "string" && ALL_SHAFTS.includes(saved.shaft)) {
      state.shaft = saved.shaft;
    }
    if (typeof saved.tableMode === "string" && VALID_TABLE_MODES.includes(saved.tableMode)) {
      state.tableMode = saved.tableMode;
    }
    if (typeof saved.module === "string" && saved.module.trim()) {
      state.module = saved.module.trim();
    }
    if (saved.roughParam === "ra" || saved.roughParam === "rz") {
      state.roughParam = saved.roughParam;
    }
    if (typeof saved.roughValue === "number" && Number.isFinite(saved.roughValue) && saved.roughValue > 0 && saved.roughValue <= LIMITS.ROUGH_MAX) {
      state.roughValue = saved.roughValue;
    }
    if (typeof saved.gradeDiam === "number" && saved.gradeDiam >= LIMITS.DIAM_MIN && saved.gradeDiam <= LIMITS.DIAM_MAX) {
      state.gradeDiam = saved.gradeDiam;
    }
    if (typeof saved.gradeIt === "number" && Number.isInteger(saved.gradeIt) && saved.gradeIt >= 1 && saved.gradeIt <= 18) {
      state.gradeIt = saved.gradeIt;
    }
  } catch (_) {
    // Игнорируем недоступный или повреждённый localStorage
  }
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      module: state.module,
      diameter: state.diameter,
      hole: state.hole,
      shaft: state.shaft,
      tableMode: state.tableMode,
      roughParam: state.roughParam,
      roughValue: state.roughValue,
      gradeDiam: state.gradeDiam,
      gradeIt: state.gradeIt
    }));
  } catch (_) {
    // Игнорируем ограничения localStorage
  }
}
