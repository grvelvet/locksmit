/**
 * Полноэкранный горизонтальный просмотр SVG-схем («Посадки» и «Шероховатость»).
 * На портретном смартфоне автоматически поворачивает сцену на 90°, а при физическом
 * повороте устройства в landscape отображает без поворота на весь экран.
 */
window.GOST = window.GOST || {};

GOST.fullscreen = (function () {
  let isOpen = false;
  let activeKind = null; // 'fit' | 'rough' | null

  function prefixSvgIds(markup, prefix) {
    return markup
      .replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}${id})`);
  }

  function buildTitle(kind) {
    const state = GOST.state;
    if (kind === "fit") {
      const banner = document.getElementById("fit-banner");
      const status = banner ? banner.textContent.trim() : "";
      return `Ø${state.diameter} ${state.hole}/${state.shaft}${status ? " · " + status : ""}`;
    }
    if (kind === "grade") {
      return `Квалитеты IT1–IT18 · Ø${state.gradeDiam} мм · IT${state.gradeIt}`;
    }
    const R = GOST.roughness;
    const pair = R.computePair(state.roughParam, state.roughValue);
    if (!pair) return "Шероховатость · ГОСТ 2789-73";
    return `Ra ${state.roughParam === "rz" ? "≈ " : ""}${R.fmtRoughUm(pair.ra)} · Rz ${state.roughParam === "ra" ? "≈ " : ""}${R.fmtRoughUm(pair.rz)} мкм`;
  }

  function populate(kind) {
    const fsSvg = document.getElementById("diagram-fs-svg");
    const titleEl = document.getElementById("diagram-fs-title");
    if (!fsSvg || !titleEl) return false;

    if (kind === "fit") {
      const src = document.getElementById("fit-svg");
      if (!src || !src.innerHTML.trim()) return false;
      fsSvg.setAttribute("viewBox", src.getAttribute("viewBox") || "0 0 460 196");
      fsSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      fsSvg.innerHTML = prefixSvgIds(src.innerHTML, "fs-");
    } else if (kind === "rough") {
      const ok = GOST.roughnessUI && GOST.roughnessUI.renderWideProfileInto
        ? GOST.roughnessUI.renderWideProfileInto(fsSvg)
        : false;
      if (!ok) return false;
      fsSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      fsSvg.innerHTML = prefixSvgIds(fsSvg.innerHTML, "fs-");
    } else if (kind === "grade") {
      const ok = GOST.gradesUI && GOST.gradesUI.renderWideChartInto
        ? GOST.gradesUI.renderWideChartInto(fsSvg)
        : false;
      if (!ok) return false;
      fsSvg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      fsSvg.innerHTML = prefixSvgIds(fsSvg.innerHTML, "fs-");
    } else {
      return false;
    }

    titleEl.textContent = buildTitle(kind);
    return true;
  }

  function open(kind) {
    if (!populate(kind)) return;
    if (GOST.calcUI && GOST.calcUI.closePicker) GOST.calcUI.closePicker();
    if (GOST.roughnessUI && GOST.roughnessUI.closeSeriesPicker) GOST.roughnessUI.closeSeriesPicker();
    if (GOST.gradesUI && GOST.gradesUI.closePicker) GOST.gradesUI.closePicker();
    if (GOST.app && GOST.app.closeModuleMenu) GOST.app.closeModuleMenu();

    activeKind = kind;
    isOpen = true;
    document.getElementById("diagram-fullscreen").hidden = false;
    document.body.classList.add("diagram-fs-open");
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    activeKind = null;
    document.getElementById("diagram-fullscreen").hidden = true;
    document.body.classList.remove("diagram-fs-open");
    const fsSvg = document.getElementById("diagram-fs-svg");
    if (fsSvg) fsSvg.innerHTML = "";
  }

  function bindTrigger(id, kind) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", () => open(kind));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(kind);
      }
    });
  }

  function bindEvents() {
    bindTrigger("fit-svg-box", "fit");
    bindTrigger("rough-svg-box", "rough");
    bindTrigger("grades-svg-box", "grade");

    const closeBtn = document.getElementById("btn-diagram-fs-close");
    if (closeBtn) closeBtn.addEventListener("click", close);
  }

  bindEvents();

  return {
    open,
    close,
    isOpen: () => isOpen,
    refresh: () => { if (isOpen && activeKind) populate(activeKind); }
  };
})();
