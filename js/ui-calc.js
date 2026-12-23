/**
 * Рендер и обработчики калькулятора (диаметр, отверстие, вал, посадка).
 */
window.GOST = window.GOST || {};

GOST.calcUI = (function () {
  const { INTERVALS, COMMON_HOLES, ALL_HOLES, COMMON_SHAFTS, ALL_SHAFTS } = GOST.data;
  const { DIAM_MIN, DIAM_MAX } = GOST.LIMITS;
  const { parseDiameter, getIntervalIndex, getDeviations, calculateFit, fmtUm, fmtAbsUm, fmtDevMm, fmtSizeMm } = GOST.calc;
  const { renderFitSVG, clearFitSVG } = GOST.svg;
  const { positionPopover } = GOST.ui;

  let activePicker = null; // 'hole' | 'shaft' | null
  let lastOnAllChange = null;
  let lastFitDevs = null; // { hDevs, sDevs }
  let pinnedFocus = null; // 'sMin'|'sMax'|'nMin'|'nMax'|'mean'|'tol'|null
  let previewFocus = null;

  function renderPickerGrid(list, currentVal) {
    return `<div class="popover-grid">${list.map(f =>
      `<button type="button" class="popover-opt ${f === currentVal ? "active" : ""}" role="option" aria-selected="${f === currentVal}" data-field="${f}">${f}</button>`
    ).join("")}</div>`;
  }

  function closePicker() {
    if (!activePicker) return;
    activePicker = null;
    document.getElementById("picker-backdrop").hidden = true;
    document.getElementById("field-popover").hidden = true;
    document.getElementById("btn-hole-picker").setAttribute("aria-expanded", "false");
    document.getElementById("btn-shaft-picker").setAttribute("aria-expanded", "false");
  }

  function repositionPicker() {
    if (!activePicker) return;
    const triggerId = activePicker === "hole" ? "btn-hole-picker" : "btn-shaft-picker";
    positionPopover(document.getElementById("field-popover"), document.getElementById(triggerId), 360);
  }

  function openPicker(kind) {
    if (activePicker === kind) {
      closePicker();
      return;
    }
    if (GOST.roughnessUI && GOST.roughnessUI.closeSeriesPicker) GOST.roughnessUI.closeSeriesPicker();
    if (GOST.gradesUI && GOST.gradesUI.closePicker) GOST.gradesUI.closePicker();
    if (GOST.app && GOST.app.closeModuleMenu) GOST.app.closeModuleMenu();
    activePicker = kind;
    const isHole = kind === "hole";
    const allFields = isHole ? ALL_HOLES : ALL_SHAFTS;
    const commonFields = isHole ? COMMON_HOLES : COMMON_SHAFTS;
    const otherFields = allFields.filter(f => !commonFields.includes(f));
    const currentVal = isHole ? GOST.state.hole : GOST.state.shaft;

    const pop = document.getElementById("field-popover");
    pop.classList.toggle("is-hole", isHole);
    pop.classList.toggle("is-shaft", !isHole);
    document.getElementById("popover-title").textContent = isHole ? "Отверстие" : "Вал";
    document.getElementById("popover-body").innerHTML = `
      <div class="popover-group">
        <div class="popover-group-label">Ходовые</div>
        ${renderPickerGrid(commonFields, currentVal)}
      </div>
      <div class="popover-group">
        <div class="popover-group-label">Прочие</div>
        ${renderPickerGrid(otherFields, currentVal)}
      </div>
    `;

    document.getElementById("btn-hole-picker").setAttribute("aria-expanded", String(isHole));
    document.getElementById("btn-shaft-picker").setAttribute("aria-expanded", String(!isHole));
    document.getElementById("picker-backdrop").hidden = false;
    pop.hidden = false;
    repositionPicker();

    const activeOpt = pop.querySelector(".popover-opt.active");
    if (activeOpt) activeOpt.scrollIntoView({ block: "nearest" });
  }

  function renderFieldControls() {
    document.getElementById("hole-picker-val").textContent = GOST.state.hole;
    document.getElementById("shaft-picker-val").textContent = GOST.state.shaft;
  }

  function clearZone(prefix, message) {
    document.getElementById(`${prefix}-es-mm`).textContent = "—";
    document.getElementById(`${prefix}-ei-mm`).textContent = "—";
    document.getElementById(`${prefix}-um-str`).textContent = message;
    document.getElementById(`${prefix}-min`).textContent = "—";
    document.getElementById(`${prefix}-max`).textContent = "—";
    document.getElementById(`${prefix}-tol`).textContent = "—";
    document.getElementById(`${prefix}-mid`).textContent = "—";
  }

  function renderZone(prefix, d, devs) {
    const [es, ei] = devs;
    const itVal = es - ei;
    const midUm = (es + ei) / 2;
    document.getElementById(`${prefix}-es-mm`).textContent = fmtDevMm(es);
    document.getElementById(`${prefix}-ei-mm`).textContent = fmtDevMm(ei);
    document.getElementById(`${prefix}-um-str`).textContent = `${fmtUm(es)} / ${fmtUm(ei)} мкм`;
    document.getElementById(`${prefix}-min`).innerHTML = `${fmtSizeMm(d, ei)} <span class="unit">мм</span>`;
    document.getElementById(`${prefix}-max`).innerHTML = `${fmtSizeMm(d, es)} <span class="unit">мм</span>`;
    document.getElementById(`${prefix}-tol`).textContent = `IT ${fmtAbsUm(itVal)} мкм`;
    document.getElementById(`${prefix}-mid`).innerHTML = `${fmtSizeMm(d, midUm)} <span class="unit">мм</span>`;
  }

  function clearFit(message) {
    const fitBanner = document.getElementById("fit-banner");
    fitBanner.className = "fit-pill fit-transition";
    fitBanner.textContent = message;
    const fitBannerMob = document.getElementById("fit-banner-mobile");
    if (fitBannerMob) {
      fitBannerMob.className = "fit-pill fit-transition fit-title-pill";
      fitBannerMob.textContent = message;
    }
    document.getElementById("fit-metrics").innerHTML = "";
    lastFitDevs = null;
    clearFitSVG();
  }

  function effectiveFocus() {
    return previewFocus || pinnedFocus;
  }

  function syncMetricActiveState() {
    const current = effectiveFocus();
    document.querySelectorAll("#fit-metrics .limit-item[data-focus]").forEach((el) => {
      const isAct = el.dataset.focus === current;
      el.classList.toggle("is-active", isAct);
      el.setAttribute("aria-pressed", String(el.dataset.focus === pinnedFocus));
    });
  }

  function redrawFitSVG() {
    if (!lastFitDevs) return;
    const { hDevs, sDevs } = lastFitDevs;
    renderFitSVG(hDevs[0], hDevs[1], sDevs[0], sDevs[1], effectiveFocus());
    syncMetricActiveState();
  }

  function metricCard(focusKey, label, valueHtml, subHtml) {
    return `
      <div class="limit-item" data-focus="${focusKey}" role="button" tabindex="0" aria-pressed="false" title="Подсветить расчёт на схеме">
        <div class="limit-label">${label}</div>
        <div class="limit-val mono">${valueHtml}</div>
        ${subHtml ? `<div class="limit-sub mono">${subHtml}</div>` : ""}
      </div>
    `;
  }

  function renderFitMetrics(fit) {
    const fitBanner = document.getElementById("fit-banner");
    const fitMetricsEl = document.getElementById("fit-metrics");

    let fitType = "";
    let fitClass = "";
    let metricsHTML = "";

    if (fit.kind === "clearance") {
      fitType = "Зазор";
      fitClass = "fit-clearance";
      metricsHTML =
        metricCard("sMin", "Мин. зазор", `<span class="val-clearance">${fmtDevMm(fit.sMin)}</span> <span class="unit">мм</span>`, `${fmtUm(fit.sMin)} мкм`) +
        metricCard("sMax", "Макс. зазор", `<span class="val-clearance">${fmtDevMm(fit.sMax)}</span> <span class="unit">мм</span>`, `${fmtUm(fit.sMax)} мкм`) +
        metricCard("mean", "Средний зазор", `${fmtDevMm(fit.meanClearance)} <span class="unit">мм</span>`, `${fmtUm(fit.meanClearance)} мкм`) +
        metricCard("tol", "Допуск", `${fmtDevMm(fit.fitTol).replace("+", "")} <span class="unit">мм</span>`, `${fmtAbsUm(fit.fitTol)} мкм`);
    } else if (fit.kind === "interference") {
      fitType = "Натяг";
      fitClass = "fit-interference";
      metricsHTML =
        metricCard("nMin", "Мин. натяг", `<span class="val-interference">${fmtDevMm(fit.nMin)}</span> <span class="unit">мм</span>`, `${fmtUm(fit.nMin)} мкм`) +
        metricCard("nMax", "Макс. натяг", `<span class="val-interference">${fmtDevMm(fit.nMax)}</span> <span class="unit">мм</span>`, `${fmtUm(fit.nMax)} мкм`) +
        metricCard("mean", "Средний натяг", `${fmtDevMm(fit.nMean)} <span class="unit">мм</span>`, `${fmtUm(fit.nMean)} мкм`) +
        metricCard("tol", "Допуск", `${fmtDevMm(fit.fitTol).replace("+", "")} <span class="unit">мм</span>`, `${fmtAbsUm(fit.fitTol)} мкм`);
    } else {
      fitType = "Переходная";
      fitClass = "fit-transition";
      const meanHtml = fit.meanClearance >= 0
        ? `<span class="val-clearance">${fmtDevMm(fit.meanClearance)}</span> <span class="unit">мм</span>`
        : `<span class="val-interference">${fmtDevMm(-fit.meanClearance)}</span> <span class="unit">мм</span>`;
      const meanSub = fit.meanClearance >= 0
        ? `зазор ${fmtUm(fit.meanClearance)} мкм`
        : `натяг ${fmtUm(-fit.meanClearance)} мкм`;
      metricsHTML =
        metricCard("sMax", "Макс. зазор", `<span class="val-clearance">${fmtDevMm(fit.sMax)}</span> <span class="unit">мм</span>`, `${fmtUm(fit.sMax)} мкм`) +
        metricCard("nMax", "Макс. натяг", `<span class="val-interference">${fmtDevMm(fit.nMax)}</span> <span class="unit">мм</span>`, `${fmtUm(fit.nMax)} мкм`) +
        metricCard("mean", "Среднее", meanHtml, meanSub) +
        metricCard("tol", "Допуск", `${fmtDevMm(fit.fitTol).replace("+", "")} <span class="unit">мм</span>`, `${fmtAbsUm(fit.fitTol)} мкм`);
    }

    fitBanner.className = "fit-pill " + fitClass;
    fitBanner.textContent = fitType;
    const fitBannerMob = document.getElementById("fit-banner-mobile");
    if (fitBannerMob) {
      fitBannerMob.className = "fit-pill " + fitClass + " fit-title-pill";
      fitBannerMob.textContent = fitType;
    }
    fitMetricsEl.innerHTML = metricsHTML;

    // Если сохранённый фокус не подходит к новому типу посадки — сбрасываем
    if (pinnedFocus && !fitMetricsEl.querySelector(`[data-focus="${pinnedFocus}"]`)) {
      pinnedFocus = null;
    }
    if (previewFocus && !fitMetricsEl.querySelector(`[data-focus="${previewFocus}"]`)) {
      previewFocus = null;
    }
  }

  function updateCalculator() {
    const state = GOST.state;
    const d = state.diameter;
    const idx = getIntervalIndex(d);
    const badge = document.getElementById("interval-badge");
    const itvText = document.getElementById("interval-text");

    document.getElementById("hole-picker-val").textContent = state.hole;
    document.getElementById("shaft-picker-val").textContent = state.shaft;

    const itvMob = document.getElementById("interval-mobile");

    const rangeStr = `${DIAM_MIN}–${DIAM_MAX} мм`;
    if (idx === -1) {
      badge.classList.add("error");
      itvText.textContent = rangeStr;
      if (itvMob) {
        itvMob.textContent = rangeStr;
        itvMob.classList.add("error");
      }
      clearZone("hole", `Вне ${rangeStr}`);
      clearZone("shaft", `Вне ${rangeStr}`);
      clearFit("Нет данных");
      return;
    }

    badge.classList.remove("error");
    const itvLabel = INTERVALS[idx].label + " мм";
    itvText.textContent = itvLabel;
    if (itvMob) {
      itvMob.textContent = itvLabel;
      itvMob.classList.remove("error");
    }

    const hDevs = getDeviations(state.hole, idx);
    const sDevs = getDeviations(state.shaft, idx);

    if (hDevs) renderZone("hole", d, hDevs);
    else clearZone("hole", "Не нормировано");

    if (sDevs) renderZone("shaft", d, sDevs);
    else clearZone("shaft", "Не нормировано");

    if (!hDevs || !sDevs) {
      clearFit("Не нормировано");
      return;
    }

    renderFitMetrics(calculateFit(hDevs, sDevs));
    lastFitDevs = { hDevs, sDevs };
    redrawFitSVG();
  }

  function stepDiameter(delta, onAllChange) {
    const cur = isNaN(GOST.state.diameter) ? 40 : GOST.state.diameter;
    const next = Math.min(DIAM_MAX, Math.max(DIAM_MIN, Math.round(cur + delta)));
    GOST.state.diameter = next;
    document.getElementById("input-diam").value = next;
    onAllChange(true);
  }

  function bindEvents(onAllChange) {
    const inputDiam = document.getElementById("input-diam");
    inputDiam.addEventListener("input", (e) => {
      GOST.state.diameter = parseDiameter(e.target.value);
      onAllChange(true);
    });

    inputDiam.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        stepDiameter(1, onAllChange);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepDiameter(-1, onAllChange);
      }
    });

    lastOnAllChange = onAllChange;
    document.getElementById("btn-diam-dec").addEventListener("click", () => stepDiameter(-1, onAllChange));
    document.getElementById("btn-diam-inc").addEventListener("click", () => stepDiameter(1, onAllChange));

    document.getElementById("btn-hole-picker").addEventListener("click", () => openPicker("hole"));
    document.getElementById("btn-shaft-picker").addEventListener("click", () => openPicker("shaft"));
    document.getElementById("btn-popover-close").addEventListener("click", closePicker);

    document.getElementById("popover-body").addEventListener("click", (e) => {
      const btn = e.target.closest(".popover-opt[data-field]");
      if (!btn || !activePicker) return;
      if (activePicker === "hole") GOST.state.hole = btn.dataset.field;
      else GOST.state.shaft = btn.dataset.field;
      closePicker();
      if (lastOnAllChange) lastOnAllChange(false);
    });

    const fitMetricsEl = document.getElementById("fit-metrics");
    fitMetricsEl.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(".limit-item[data-focus]");
      if (!card || previewFocus === card.dataset.focus) return;
      previewFocus = card.dataset.focus;
      redrawFitSVG();
    });
    fitMetricsEl.addEventListener("pointerleave", () => {
      if (previewFocus === null) return;
      previewFocus = null;
      redrawFitSVG();
    });
    fitMetricsEl.addEventListener("click", (e) => {
      const card = e.target.closest(".limit-item[data-focus]");
      if (!card) return;
      const key = card.dataset.focus;
      pinnedFocus = pinnedFocus === key ? null : key;
      previewFocus = null;
      redrawFitSVG();
    });
    fitMetricsEl.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".limit-item[data-focus]");
      if (!card) return;
      e.preventDefault();
      const key = card.dataset.focus;
      pinnedFocus = pinnedFocus === key ? null : key;
      previewFocus = null;
      redrawFitSVG();
    });
  }

  return {
    renderFieldControls,
    updateCalculator,
    closePicker,
    repositionPicker,
    isPickerOpen: () => activePicker !== null,
    bindEvents
  };
})();
