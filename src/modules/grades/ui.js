import * as G from "./data.js";
import { LIMITS } from "../../core/constants.js";
import { parseDiameter, isHoleField } from "../fits/calc.js";
import { COMMON_HOLES, COMMON_SHAFTS, ALL_HOLES, ALL_SHAFTS } from "../fits/data.js";
import { state } from "../../core/state.js";
import { positionPopover } from "../../core/popover.js";
const { DIAM_MIN, DIAM_MAX } = LIMITS;
let onBeforeOpenPicker = null;
let onJumpToModule = null;
export function setGradesCallbacks({ beforeOpenPicker, jumpToModule }) {
  onBeforeOpenPicker = beforeOpenPicker || null;
  onJumpToModule = jumpToModule || null;
}


  function getFieldsForGrade(grade) {
    const suffix = String(grade);
    const matchGrade = (list) => list.filter((f) => f.replace(/^[A-Za-z]+/, "") === suffix);
    let holes = matchGrade(COMMON_HOLES);
    let shafts = matchGrade(COMMON_SHAFTS);
    if (!holes.length) holes = matchGrade(ALL_HOLES);
    if (!shafts.length) shafts = matchGrade(ALL_SHAFTS);
    return { holes, shafts };
  }

  function renderFieldsRow(grade) {
    const row = document.getElementById("grade-fields-row");
    if (!row) return;
    const { holes, shafts } = getFieldsForGrade(grade);
    const chips = [
      ...holes.map((f) => `<button type="button" class="grade-field-chip is-hole mono" data-jump-field="${f}" title="Открыть ${f} в «Посадках»">${f}</button>`),
      ...shafts.map((f) => `<button type="button" class="grade-field-chip is-shaft mono" data-jump-field="${f}" title="Открыть ${f} в «Посадках»">${f}</button>`)
    ];
    if (!chips.length) {
      row.innerHTML = "";
      row.hidden = true;
      return;
    }
    row.hidden = false;
    row.innerHTML = `<span class="grade-fields-label">Поля:</span>${chips.join("")}`;
  }

  let pickerOpen = false;
  let lastOnSave = null;

  function groupPillClass(group) {
    if (group === "gauge" || group === "fine") return "fit-clearance";
    if (group === "work") return "fit-transition";
    return "fit-interference";
  }

  function barColor(group, isActive) {
    if (isActive) return "var(--primary)";
    if (group === "gauge" || group === "fine") return "var(--clearance)";
    if (group === "work") return "var(--hole-color)";
    return "var(--shaft-color)";
  }

  function renderChartSVG(row, selectedGrade, targetSvg) {
    const svg = targetSvg || document.getElementById("grades-svg");
    if (!svg || !row) return;

    const VW = 640;
    const VH = 196;
    svg.setAttribute("viewBox", `0 0 ${VW} ${VH}`);

    const PAD_L = 46;
    const PAD_R = 14;
    const TOP_Y = 24;
    const BOT_Y = 160;
    const PLOT_W = VW - PAD_L - PAD_R;
    const PLOT_H = BOT_Y - TOP_Y;

    const minVal = row.items[0].um;
    const maxVal = row.items[row.items.length - 1].um;
    const minLog = Math.log10(Math.max(0.5, minVal * 0.7));
    const maxLog = Math.log10(maxVal * 1.35);

    const mapY = (v) => BOT_Y - ((Math.log10(v) - minLog) / (maxLog - minLog)) * PLOT_H;

    // Круглые лог-деления оси Y
    const tickCandidates = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
    const ticks = tickCandidates
      .filter((t) => t >= Math.pow(10, minLog) * 0.9 && t <= Math.pow(10, maxLog) * 1.02)
      .map((t) => {
        const y = mapY(t);
        return `
          <line x1="${PAD_L}" y1="${y.toFixed(1)}" x2="${VW - PAD_R}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="0.75" opacity="0.55" />
          <line x1="${PAD_L - 4}" y1="${y.toFixed(1)}" x2="${PAD_L}" y2="${y.toFixed(1)}" stroke="var(--border-strong)" stroke-width="1" />
          <text x="${PAD_L - 7}" y="${(y + 3.4).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="9" font-family="var(--font-mono)" font-weight="600">${t >= 1000 ? `${t / 1000}к` : t}</text>
        `;
      }).join("");

    const count = row.items.length;
    const slotW = PLOT_W / count;
    const barW = Math.max(12, slotW - 7);

    const bars = row.items.map((item, idx) => {
      const cx = PAD_L + idx * slotW + slotW / 2;
      const x = cx - barW / 2;
      const yTop = mapY(item.um);
      const h = Math.max(4, BOT_Y - yTop);
      const isAct = item.grade === selectedGrade;
      const fill = barColor(item.meta.group, isAct);
      const valLabel = item.um >= 1000
        ? `${(item.um / 1000).toFixed(item.um % 1000 === 0 ? 0 : 1)}к`
        : G.fmtGradeUm(item.um);
      return `
        <g class="grade-bar${isAct ? " is-active" : ""}" data-grade="${item.grade}" role="button" tabindex="0" aria-label="IT${item.grade}: ${G.fmtGradeUm(item.um)} мкм">
          <rect x="${(cx - slotW / 2).toFixed(1)}" y="${TOP_Y}" width="${slotW.toFixed(1)}" height="${(BOT_Y - TOP_Y + 26).toFixed(1)}" fill="transparent" />
          <rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}" opacity="${isAct ? "1" : "0.68"}" />
          ${isAct ? `<rect x="${(x - 1.5).toFixed(1)}" y="${(yTop - 1.5).toFixed(1)}" width="${(barW + 3).toFixed(1)}" height="${(h + 3).toFixed(1)}" rx="3" fill="none" stroke="var(--primary)" stroke-width="1.6" />` : ""}
          <text class="grade-bar-val" x="${cx.toFixed(1)}" y="${Math.max(13, yTop - 4).toFixed(1)}" text-anchor="middle" fill="${isAct ? "var(--primary)" : "var(--text-muted)"}" font-size="${isAct ? "9.5" : "7.8"}" font-family="var(--font-mono)" font-weight="${isAct ? "800" : "600"}">${valLabel}</text>
          <text x="${cx.toFixed(1)}" y="${(BOT_Y + 14).toFixed(1)}" text-anchor="middle" fill="${isAct ? "var(--primary)" : "var(--text-muted)"}" font-size="${isAct ? "10" : "8.6"}" font-family="var(--font-mono)" font-weight="${isAct ? "800" : "600"}">${item.grade}</text>
        </g>
      `;
    }).join("");

    const actItem = row.items.find((it) => it.grade === selectedGrade) || row.items[6];
    svg.innerHTML = `
      <text x="${PAD_L - 7}" y="13" text-anchor="end" fill="var(--text-muted)" font-size="8.8" font-family="var(--font-sans)" font-weight="700">мкм</text>
      <text class="grade-chart-subtitle" x="${PAD_L + 6}" y="13" text-anchor="start" fill="var(--text-muted)" font-size="9" font-family="var(--font-sans)" font-weight="700">Лог. шкала IT1–IT18 · Ø${state.gradeDiam} мм</text>
      <text x="${VW - PAD_R}" y="13" text-anchor="end" fill="var(--primary)" font-size="9.5" font-family="var(--font-mono)" font-weight="800">IT${actItem.grade} = ${G.fmtGradeUm(actItem.um)} мкм</text>
      <line x1="${PAD_L}" y1="${TOP_Y}" x2="${PAD_L}" y2="${BOT_Y}" stroke="var(--border-strong)" stroke-width="1" />
      <line x1="${PAD_L}" y1="${BOT_Y}" x2="${VW - PAD_R}" y2="${BOT_Y}" stroke="var(--border-strong)" stroke-width="1" />
      ${ticks}
      ${bars}
      <text class="grade-chart-xtitle" x="${VW / 2}" y="${VH - 5}" text-anchor="middle" fill="var(--text-muted)" font-size="8.8" font-family="var(--font-sans)" font-weight="600">Номер квалитета IT (меньше — точнее)</text>
    `;
  }

  function renderTable(row, selectedGrade) {
    const tbody = document.getElementById("grades-tbody");
    if (!tbody || !row) return;
    tbody.innerHTML = row.items.map((item) => {
      const isAct = item.grade === selectedGrade;
      return `
        <tr class="${isAct ? "is-active" : ""}" data-grade="${item.grade}" role="button" tabindex="0" aria-selected="${isAct}">
          <td class="mono g-col-it">IT${item.grade}${item.preferred ? `<span class="g-pref-tag" title="Предпочтительный (основной) квалитет по ГОСТ 25347-82" aria-label="предпочтительный">ПРЕДП.</span>` : ""}</td>
          <td class="mono g-col-um">${G.fmtGradeUm(item.um)}</td>
          <td class="mono g-col-mm">${G.fmtGradeMm(item.um)}</td>
          <td class="mono g-col-ki">${item.factor ? `${item.factor}·i` : "—"}</td>
          <td class="mono g-col-ra">${item.meta.ra}</td>
          <td class="g-col-proc">${item.meta.process}</td>
        </tr>
      `;
    }).join("");
  }

  function clearGrades() {
    const rangeStr = `${DIAM_MIN}–${DIAM_MAX} мм`;
    const badge = document.getElementById("grades-interval-badge");
    const itvText = document.getElementById("grades-interval-text");
    if (badge) badge.classList.add("error");
    if (itvText) itvText.textContent = rangeStr;

    const pill = document.getElementById("grades-group-pill");
    if (pill) {
      pill.className = "fit-pill fit-interference";
      pill.textContent = "Нет данных";
    }
    const umEl = document.getElementById("grade-val-um");
    if (umEl) umEl.textContent = "—";
    const mmEl = document.getElementById("grade-val-mm");
    if (mmEl) mmEl.textContent = "—";
    const formulaEl = document.getElementById("grade-val-formula");
    if (formulaEl) formulaEl.textContent = `Вне ${rangeStr}`;
    const procEl = document.getElementById("grade-proc-val");
    if (procEl) procEl.textContent = "—";
    const raEl = document.getElementById("grade-ra-val");
    if (raEl) raEl.textContent = "—";
    const noteEl = document.getElementById("grade-note-val");
    if (noteEl) noteEl.textContent = `Введите диаметр ${rangeStr}`;
    const fieldsEl = document.getElementById("grade-fields-row");
    if (fieldsEl) {
      fieldsEl.innerHTML = "";
      fieldsEl.hidden = true;
    }

    const svg = document.getElementById("grades-svg");
    if (svg) svg.innerHTML = "";
    const tbody = document.getElementById("grades-tbody");
    if (tbody) tbody.innerHTML = "";
  }

  function updateGrades() {
    const grade = G.ALL_GRADES.includes(state.gradeIt) ? state.gradeIt : 7;
    const pickerVal = document.getElementById("grades-picker-val");
    if (pickerVal) pickerVal.textContent = `IT${grade}`;

    const row = G.getGradeRow(state.gradeDiam);
    if (!row) {
      clearGrades();
      return;
    }

    const badge = document.getElementById("grades-interval-badge");
    const itvText = document.getElementById("grades-interval-text");
    if (badge) badge.classList.remove("error");
    if (itvText) itvText.textContent = `${row.interval.label} мм`;

    const act = row.items.find((it) => it.grade === grade) || row.items[6];
    const pill = document.getElementById("grades-group-pill");
    if (pill) {
      pill.className = `fit-pill ${groupPillClass(act.meta.group)}`;
      pill.textContent = act.meta.groupLabel;
    }
    const pillMob = document.getElementById("grades-group-mobile");
    if (pillMob) {
      pillMob.className = `fit-pill ${groupPillClass(act.meta.group)} grades-title-pill`;
      pillMob.textContent = act.meta.groupLabel;
    }

    document.getElementById("grade-selected-title").textContent = `IT${act.grade} · величина допуска`;
    document.getElementById("grade-val-um").innerHTML = `${G.fmtGradeUm(act.um)} <span class="unit">мкм</span>`;
    document.getElementById("grade-val-mm").textContent = `${G.fmtGradeMm(act.um)} мм`;
    document.getElementById("grade-val-formula").textContent = act.factor
      ? `${act.factor}·i  (i ≈ ${row.unitUm.toFixed(2)} мкм)`
      : "табличное значение ГОСТ 25346-89";

    document.getElementById("grade-proc-val").textContent = act.meta.process;
    document.getElementById("grade-ra-val").textContent = `Ra ≈ ${act.meta.ra} мкм`;
    document.getElementById("grade-note-val").textContent = act.meta.note;
    renderFieldsRow(act.grade);

    renderChartSVG(row, grade);
    renderTable(row, grade);
    syncTableScrollFade();
  }

  function syncTableScrollFade() {
    const wrap = document.querySelector(".grades-table-wrap");
    const card = document.querySelector(".grades-table-card");
    if (!wrap || !card) return;
    const canScroll = wrap.scrollWidth > wrap.clientWidth + 2;
    const atEnd = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 4;
    card.classList.toggle("has-scroll-hint", canScroll && !atEnd);
  }

  function closePicker() {
    if (!pickerOpen) return;
    pickerOpen = false;
    document.getElementById("picker-backdrop").hidden = true;
    document.getElementById("grades-popover").hidden = true;
    const btn = document.getElementById("btn-grades-picker");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function repositionPicker() {
    if (!pickerOpen) return;
    positionPopover(document.getElementById("grades-popover"), document.getElementById("btn-grades-picker"), 340);
  }

  function openPicker() {
    if (pickerOpen) {
      closePicker();
      return;
    }
    if (onBeforeOpenPicker) onBeforeOpenPicker();

    pickerOpen = true;
    const cur = state.gradeIt;
    const pop = document.getElementById("grades-popover");
    const other = G.ALL_GRADES.filter((g) => !G.PREFERRED_GRADES.includes(g));
    const renderGrid = (list) => `<div class="popover-grid">${list.map((g) =>
      `<button type="button" class="popover-opt${g === cur ? " active" : ""}" role="option" aria-selected="${g === cur}" data-grade="${g}">IT${g}</button>`
    ).join("")}</div>`;

    document.getElementById("grades-popover-body").innerHTML = `
      <div class="popover-group">
        <div class="popover-group-label">Предпочтительные (ГОСТ 25347-82)</div>
        ${renderGrid(G.PREFERRED_GRADES)}
      </div>
      <div class="popover-group">
        <div class="popover-group-label">Прочие</div>
        ${renderGrid(other)}
      </div>
    `;

    document.getElementById("btn-grades-picker").setAttribute("aria-expanded", "true");
    document.getElementById("picker-backdrop").hidden = false;
    pop.hidden = false;
    repositionPicker();
  }

  function setGrade(grade) {
    if (!G.ALL_GRADES.includes(grade)) return;
    state.gradeIt = grade;
    updateGrades();
    if (lastOnSave) lastOnSave();
  }

  function stepDiameter(delta) {
    const cur = Number.isFinite(state.gradeDiam) ? state.gradeDiam : 40;
    const next = Math.min(DIAM_MAX, Math.max(DIAM_MIN, Math.round(cur + delta)));
    state.gradeDiam = next;
    document.getElementById("input-grades-diam").value = next;
    updateGrades();
    if (lastOnSave) lastOnSave();
  }

  function syncInputFromState() {
    const input = document.getElementById("input-grades-diam");
    if (input) input.value = state.gradeDiam;
  }

  function renderWideChartInto(svgEl) {
    const row = G.getGradeRow(state.gradeDiam);
    if (!row || !svgEl) return false;
    renderChartSVG(row, state.gradeIt, svgEl);
    return true;
  }

  function bindEvents(onSave) {
    lastOnSave = onSave;
    const input = document.getElementById("input-grades-diam");
    input.addEventListener("input", (e) => {
      state.gradeDiam = parseDiameter(e.target.value);
      updateGrades();
      if (lastOnSave) lastOnSave();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        stepDiameter(1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepDiameter(-1);
      }
    });

    document.getElementById("btn-grades-dec").addEventListener("click", () => stepDiameter(-1));
    document.getElementById("btn-grades-inc").addEventListener("click", () => stepDiameter(1));
    document.getElementById("btn-grades-picker").addEventListener("click", openPicker);
    document.getElementById("btn-grades-popover-close").addEventListener("click", closePicker);

    document.getElementById("grades-popover-body").addEventListener("click", (e) => {
      const btn = e.target.closest(".popover-opt[data-grade]");
      if (!btn) return;
      closePicker();
      setGrade(parseInt(btn.dataset.grade, 10));
    });

    const chart = document.getElementById("grades-svg");
    chart.addEventListener("click", (e) => {
      const bar = e.target.closest(".grade-bar[data-grade]");
      if (!bar) return;
      e.stopPropagation(); // не открывать fullscreen при клике на столбец
      setGrade(parseInt(bar.dataset.grade, 10));
    });
    chart.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const bar = e.target.closest(".grade-bar[data-grade]");
      if (!bar) return;
      e.preventDefault();
      e.stopPropagation();
      setGrade(parseInt(bar.dataset.grade, 10));
    });

    const tbody = document.getElementById("grades-tbody");
    const tableWrap = document.querySelector(".grades-table-wrap");
    if (tableWrap) {
      tableWrap.addEventListener("scroll", syncTableScrollFade, { passive: true });
      window.addEventListener("resize", syncTableScrollFade, { passive: true });
    }
    tbody.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-grade]");
      if (!tr) return;
      setGrade(parseInt(tr.dataset.grade, 10));
    });
    tbody.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tr = e.target.closest("tr[data-grade]");
      if (!tr) return;
      e.preventDefault();
      setGrade(parseInt(tr.dataset.grade, 10));
    });

    const fieldsRow = document.getElementById("grade-fields-row");
    if (fieldsRow) {
      fieldsRow.addEventListener("click", (e) => {
        const chip = e.target.closest(".grade-field-chip[data-jump-field]");
        if (!chip) return;
        const field = chip.dataset.jumpField;
        if (isHoleField(field)) state.hole = field;
        else state.shaft = field;
        if (Number.isFinite(state.gradeDiam) && state.gradeDiam >= DIAM_MIN && state.gradeDiam <= DIAM_MAX) {
          state.diameter = state.gradeDiam;
          const diamInput = document.getElementById("input-diam");
          if (diamInput) diamInput.value = state.gradeDiam;
        }
        if (onJumpToModule) onJumpToModule("fits");
      });
    }
  }

export function isPickerOpen() { return pickerOpen; }
export { bindEvents, updateGrades, syncInputFromState, renderWideChartInto, closePicker, repositionPicker };
