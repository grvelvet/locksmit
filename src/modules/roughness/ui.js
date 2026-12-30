import * as R from "./data.js";
import { LIMITS } from "../../core/constants.js";
import { state, isMobilePortrait } from "../../core/state.js";
import { positionPopover } from "../../core/popover.js";
const { ROUGH_MAX, RA_PREF_MAX, RZ_PREF_MAX } = LIMITS;
let onBeforeOpenPicker = null;
export function setOnBeforeOpenRoughPicker(fn) { onBeforeOpenPicker = fn; }

  const PROFILE = R.buildNormalizedProfile(240);
  let lastIsMobile = isMobilePortrait();

  let activeFocus = null; // 'ra' | 'rz' | null
  let previewFocus = null;
  let seriesOpen = false;
  let lastOnSave = null;

  function effectiveFocus() {
    return previewFocus || activeFocus;
  }

  function renderProfileSVG(pair, targetSvg, forceWide) {
    const svg = targetSvg || document.getElementById("rough-svg");
    if (!svg) return;

    const isMobile = !forceWide && isMobilePortrait();
    const VW = isMobile ? 360 : 560;
    const VH = isMobile ? 222 : 192;
    svg.setAttribute("viewBox", `0 0 ${VW} ${VH}`);

    const AXIS_X = isMobile ? 48 : 52;
    const PLOT_L = isMobile ? 56 : 64;
    const PLOT_R = isMobile ? 276 : 442;
    const PLOT_W = PLOT_R - PLOT_L;
    const TOP_Y = isMobile ? 34 : 26;
    const BOT_Y = isMobile ? 174 : 156;
    const MID_Y = (TOP_Y + BOT_Y) / 2;
    const HALF_H = (BOT_Y - TOP_Y) / 2 - (isMobile ? 6 : 5);

    const mapX = (nx) => PLOT_L + nx * PLOT_W;
    const mapY = (ny) => MID_Y - (ny * HALF_H) / 1.15;

    const focus = effectiveFocus();
    const isRa = focus === "ra";
    const isRz = focus === "rz";
    const dimProfile = focus && !isRa && !isRz ? "0.35" : "1";

    const linePts = PROFILE.points
      .map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`)
      .join(" ");

    const areaD =
      `M ${mapX(0).toFixed(1)} ${MID_Y.toFixed(1)} ` +
      PROFILE.points.map((p) => `L ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`).join(" ") +
      ` L ${mapX(1).toFixed(1)} ${MID_Y.toFixed(1)} Z`;

    const raNorm = (PROFILE.normRz / 2) * (pair.ra / pair.rz);
    const yRaTop = mapY(raNorm);
    const yPeakAvg = mapY(1.0);
    const yValAvg = mapY(-1.0);
    const yAxisTop = mapY(1.1);
    const yAxisBot = mapY(-1.1);

    const halo = 'paint-order="stroke" stroke="var(--surface-3)" stroke-width="3.5" stroke-linejoin="round"';
    const fsTick = isMobile ? 10.5 : 8.8;
    const fsZero = isMobile ? 11.5 : 10;
    const fsHead = isMobile ? 10.5 : 9;
    const fsTag = isMobile ? 10 : 8.8;
    const fsVal = isMobile ? 11.5 : 10.2;
    const rightEdge = VW - (isMobile ? 8 : 14);

    // Подписи формул справа вверху
    let formulaSvg = "";
    if (isRa) {
      formulaSvg = `<text x="${rightEdge}" y="${isMobile ? 16 : 14}" text-anchor="end" fill="var(--hole-color)" font-size="${isMobile ? 10.5 : 9.5}" font-family="var(--font-mono)" font-weight="800">${isMobile ? `Ra = (1/l)∫|y|dx` : `Ra = (1/l) ∫|y| dx  ·  Ra ${pair.param === "rz" ? "≈" : "="} ${R.fmtRoughUm(pair.ra)} мкм`}</text>`;
    } else if (isRz) {
      formulaSvg = `<text x="${rightEdge}" y="${isMobile ? 16 : 14}" text-anchor="end" fill="var(--shaft-color)" font-size="${isMobile ? 10.5 : 9.5}" font-family="var(--font-mono)" font-weight="800">${isMobile ? `Rz = (∑5в + ∑|5н|)/5` : `Rz = (∑5 выс. + ∑|5 впад.|) / 5  ·  Rz ${pair.param === "ra" ? "≈" : "="} ${R.fmtRoughUm(pair.rz)} мкм`}</text>`;
    } else if (isMobile) {
      formulaSvg = `
        <text x="${rightEdge}" y="16" text-anchor="end" font-size="10.5" font-family="var(--font-sans)" font-weight="700">
          <tspan fill="var(--hole-color)">Ra</tspan>
          <tspan fill="var(--text-muted)">  ·  </tspan>
          <tspan fill="var(--shaft-color)">Rz (5+5 макс.)</tspan>
        </text>
      `;
    } else {
      formulaSvg = `
        <text x="${rightEdge}" y="14" text-anchor="end" font-size="9" font-family="var(--font-sans)" font-weight="700">
          <tspan fill="var(--hole-color)">Ra</tspan>
          <tspan fill="var(--text-muted)"> — ср. |y| от m  ·  </tspan>
          <tspan fill="var(--shaft-color)">Rz ≈ 4·Ra</tspan>
          <tspan fill="var(--text-muted)"> — 5 выс. + 5 впад. (ГОСТ 2789-73)</tspan>
        </text>
      `;
    }

    // 5 наибольших вершин и 5 наибольших впадин (из 8 неровностей)
    const extOpacity = isRa ? "0.18" : (isRz ? "1" : "0.85");
    const extRadius = isRz ? (isMobile ? "4.0" : "3.6") : (isMobile ? "2.9" : "2.6");
    const stemOpacity = isRz ? "0.7" : "0";
    const topPeaks = PROFILE.topPeaks;
    const topValleys = PROFILE.topValleys;
    const peakStems = topPeaks
      .map((p) => `<line x1="${mapX(p.x).toFixed(1)}" y1="${MID_Y.toFixed(1)}" x2="${mapX(p.x).toFixed(1)}" y2="${mapY(p.y).toFixed(1)}" stroke="var(--shaft-color)" stroke-width="1" stroke-dasharray="2,2" opacity="${stemOpacity}" />`)
      .join("");
    const valleyStems = topValleys
      .map((v) => `<line x1="${mapX(v.x).toFixed(1)}" y1="${MID_Y.toFixed(1)}" x2="${mapX(v.x).toFixed(1)}" y2="${mapY(v.y).toFixed(1)}" stroke="var(--shaft-color)" stroke-width="1" stroke-dasharray="2,2" opacity="${stemOpacity}" />`)
      .join("");
    const peakDots = topPeaks
      .map((p) => `<circle cx="${mapX(p.x).toFixed(1)}" cy="${mapY(p.y).toFixed(1)}" r="${extRadius}" fill="var(--shaft-color)" stroke="var(--surface-3)" stroke-width="1.2" opacity="${extOpacity}" />`)
      .join("");
    const valleyDots = topValleys
      .map((v) => `<circle cx="${mapX(v.x).toFixed(1)}" cy="${mapY(v.y).toFixed(1)}" r="${extRadius}" fill="var(--shaft-color)" stroke="var(--surface-3)" stroke-width="1.2" opacity="${extOpacity}" />`)
      .join("");

    // Деления оси Y (симметрично относительно средней линии 0: +Rz/2, +Ra, 0, −Ra, −Rz/2)
    const yRaBot = mapY(-raNorm);
    const yTicks = [
      { y: yPeakAvg, label: "+" + R.fmtRoughUm(pair.rz / 2), zero: false },
      { y: yRaTop, label: "+" + R.fmtRoughUm(pair.ra), zero: false },
      { y: MID_Y, label: "0", zero: true },
      { y: yRaBot, label: "−" + R.fmtRoughUm(pair.ra), zero: false },
      { y: yValAvg, label: "−" + R.fmtRoughUm(pair.rz / 2), zero: false }
    ].map((t) => `
      <line x1="${AXIS_X}" y1="${t.y.toFixed(1)}" x2="${PLOT_R}" y2="${t.y.toFixed(1)}" stroke="${t.zero ? "var(--text-muted)" : "var(--border)"}" stroke-width="${t.zero ? "1.35" : "0.75"}" ${t.zero ? 'stroke-dasharray="5,3"' : 'opacity="0.55"'} />
      <line x1="${AXIS_X - 4}" y1="${t.y.toFixed(1)}" x2="${AXIS_X}" y2="${t.y.toFixed(1)}" stroke="${t.zero ? "var(--text)" : "var(--border-strong)"}" stroke-width="${t.zero ? "1.5" : "1"}" />
      <text x="${AXIS_X - 7}" y="${(t.y + 3.6).toFixed(1)}" text-anchor="end" fill="${t.zero ? "var(--text)" : "var(--text-muted)"}" font-size="${t.zero ? fsZero : fsTick}" font-family="var(--font-mono)" font-weight="${t.zero ? "800" : "600"}">${t.label}</text>
    `).join("");

    const raOpacity = isRz ? "0.22" : "1";
    const rzOpacity = isRa ? "0.22" : "1";

    // Координаты правых скобок (на мобильном Ra сверху/ближе, Rz чуть шире)
    const raLineX = PLOT_R + (isMobile ? 10 : 16);
    const raTxtX = raLineX + (isMobile ? 5 : 7);
    const rzLineX = PLOT_R + (isMobile ? 52 : 68);
    const rzTxtX = rzLineX + (isMobile ? 5 : 7);
    const raMidY = (yRaTop + MID_Y) / 2;
    const raLabelTopY = isMobile ? raMidY - 4 : raMidY - 2.5;
    const raLabelValY = isMobile ? raMidY + 9.5 : raMidY + 10.5;
    const rzLabelTopY = isMobile ? MID_Y - 2 : MID_Y - 1;
    const rzLabelValY = isMobile ? MID_Y + 12 : MID_Y + 12;

    svg.innerHTML = `
      <defs>
        <marker id="r-arrow-hole" viewBox="0 0 8 8" refX="5.5" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 2 1.2 L 6 4 L 2 6.8" fill="none" stroke="var(--hole-color)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
        <marker id="r-arrow-shaft" viewBox="0 0 8 8" refX="5.5" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 2 1.2 L 6 4 L 2 6.8" fill="none" stroke="var(--shaft-color)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
        <marker id="r-arrow-muted" viewBox="0 0 8 8" refX="5.5" refY="4" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
          <path d="M 2 1.2 L 6 4 L 2 6.8" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
      </defs>

      <text x="${AXIS_X - 7}" y="${isMobile ? 16 : 14}" text-anchor="end" fill="var(--text-muted)" font-size="${fsHead}" font-family="var(--font-sans)" font-weight="700">мкм</text>
      <text x="${AXIS_X + 8}" y="${isMobile ? 16 : 14}" text-anchor="start" fill="var(--text-muted)" font-size="${fsHead}" font-family="var(--font-sans)" font-weight="700">${isMobile ? "m — ср. линия" : "Профиль (m — ср. линия)"}</text>
      ${formulaSvg}

      <line x1="${AXIS_X}" y1="${yAxisTop.toFixed(1)}" x2="${AXIS_X}" y2="${yAxisBot.toFixed(1)}" stroke="var(--border-strong)" stroke-width="1" />
      ${yTicks}

      <!-- Полоса эквивалентной высоты Ra (от m вверх: 0 … +Ra) -->
      <rect x="${PLOT_L}" y="${yRaTop.toFixed(1)}" width="${PLOT_W}" height="${(MID_Y - yRaTop).toFixed(1)}" fill="var(--hole-bg)" opacity="${isRa ? "0.75" : (isRz ? "0.1" : "0.42")}" />
      <line x1="${PLOT_L}" y1="${yRaTop.toFixed(1)}" x2="${PLOT_R}" y2="${yRaTop.toFixed(1)}" stroke="var(--hole-color)" stroke-width="${isRa ? "1.45" : "0.95"}" stroke-dasharray="3,2.5" opacity="${raOpacity}" />

      <!-- Площадь отклонений |y|, выноски 5+5 макс. (при фокусе Rz) и кривая профиля -->
      <path d="${areaD}" fill="var(--hole-color)" opacity="${isRa ? "0.26" : (isRz ? "0.05" : "0.12")}" />
      ${peakStems}
      ${valleyStems}
      <polyline points="${linePts}" fill="none" stroke="var(--text)" stroke-width="${dimProfile === "1" ? (isMobile ? "2.0" : "1.8") : "1.4"}" stroke-linejoin="round" stroke-linecap="round" opacity="${dimProfile}" />

      <!-- Средние линии 5 вершин и 5 впадин (Rz) -->
      <line x1="${PLOT_L}" y1="${yPeakAvg.toFixed(1)}" x2="${PLOT_R + 8}" y2="${yPeakAvg.toFixed(1)}" stroke="var(--shaft-color)" stroke-width="${isRz ? "1.4" : "0.9"}" stroke-dasharray="3,2.5" opacity="${rzOpacity}" />
      <line x1="${PLOT_L}" y1="${yValAvg.toFixed(1)}" x2="${PLOT_R + 8}" y2="${yValAvg.toFixed(1)}" stroke="var(--shaft-color)" stroke-width="${isRz ? "1.4" : "0.9"}" stroke-dasharray="3,2.5" opacity="${rzOpacity}" />
      ${peakDots}
      ${valleyDots}

      <!-- Скобка Ra (справа, ближняя) -->
      <g opacity="${raOpacity}">
        <line x1="${raLineX}" y1="${yRaTop.toFixed(1)}" x2="${raLineX}" y2="${MID_Y.toFixed(1)}" stroke="var(--hole-color)" stroke-width="${isRa ? "1.9" : "1.4"}" marker-start="url(#r-arrow-hole)" marker-end="url(#r-arrow-hole)" />
        <line x1="${PLOT_R + 2}" y1="${yRaTop.toFixed(1)}" x2="${raLineX + 4}" y2="${yRaTop.toFixed(1)}" stroke="var(--hole-color)" stroke-width="1" opacity="0.6" />
        <text x="${raTxtX}" y="${raLabelTopY.toFixed(1)}" text-anchor="start" fill="var(--hole-color)" font-size="${fsTag}" font-family="var(--font-sans)" font-weight="800" ${halo}>Ra</text>
        <text x="${raTxtX}" y="${raLabelValY.toFixed(1)}" text-anchor="start" fill="var(--hole-color)" font-size="${fsVal}" font-family="var(--font-mono)" font-weight="800" ${halo}>${R.fmtRoughUm(pair.ra)}</text>
      </g>

      <!-- Скобка Rz (справа, дальняя) -->
      <g opacity="${rzOpacity}">
        <line x1="${rzLineX}" y1="${yPeakAvg.toFixed(1)}" x2="${rzLineX}" y2="${yValAvg.toFixed(1)}" stroke="var(--shaft-color)" stroke-width="${isRz ? "1.9" : "1.4"}" marker-start="url(#r-arrow-shaft)" marker-end="url(#r-arrow-shaft)" />
        <line x1="${PLOT_R + 8}" y1="${yPeakAvg.toFixed(1)}" x2="${rzLineX + 4}" y2="${yPeakAvg.toFixed(1)}" stroke="var(--shaft-color)" stroke-width="1" opacity="0.65" />
        <line x1="${PLOT_R + 8}" y1="${yValAvg.toFixed(1)}" x2="${rzLineX + 4}" y2="${yValAvg.toFixed(1)}" stroke="var(--shaft-color)" stroke-width="1" opacity="0.65" />
        <text x="${rzTxtX}" y="${rzLabelTopY.toFixed(1)}" text-anchor="start" fill="var(--shaft-color)" font-size="${fsTag}" font-family="var(--font-sans)" font-weight="800" ${halo}>Rz</text>
        <text x="${rzTxtX}" y="${rzLabelValY.toFixed(1)}" text-anchor="start" fill="var(--shaft-color)" font-size="${fsVal}" font-family="var(--font-mono)" font-weight="800" ${halo}>${R.fmtRoughUm(pair.rz)}</text>
      </g>

      <!-- Базовая длина l -->
      <line x1="${PLOT_L}" y1="${BOT_Y + 8}" x2="${PLOT_L}" y2="${BOT_Y + 21}" stroke="var(--border-strong)" stroke-width="1" />
      <line x1="${PLOT_R}" y1="${BOT_Y + 8}" x2="${PLOT_R}" y2="${BOT_Y + 21}" stroke="var(--border-strong)" stroke-width="1" />
      <line x1="${PLOT_L + 3}" y1="${BOT_Y + 15}" x2="${PLOT_R - 3}" y2="${BOT_Y + 15}" stroke="var(--text-muted)" stroke-width="1.15" marker-start="url(#r-arrow-muted)" marker-end="url(#r-arrow-muted)" />
      <text x="${(PLOT_L + PLOT_R) / 2}" y="${BOT_Y + (isMobile ? 31 : 28)}" text-anchor="middle" fill="var(--text-muted)" font-size="${isMobile ? 10.5 : 9}" font-family="var(--font-sans)" font-weight="700">базовая длина l</text>

      <text x="${rightEdge}" y="${VH - (isMobile ? 10 : 8)}" text-anchor="end" fill="var(--text-muted)" font-size="${isMobile ? 9.5 : 8.6}" font-family="var(--font-sans)" font-weight="600">усл. масштаб</text>
    `;
  }

  function renderScaleSVG(pair) {
    const svg = document.getElementById("rough-scale-svg");
    if (!svg) return;

    const param = state.roughParam;
    const series = param === "rz" ? R.RZ_SERIES : R.RA_SERIES;
    const minLog = Math.log10(series[0]);
    const maxLog = Math.log10(series[series.length - 1]);
    const L = 34;
    const R_EDGE = 526;
    const mapX = (v) => L + ((Math.log10(Math.max(series[0], Math.min(series[series.length - 1], v))) - minLog) / (maxLog - minLog)) * (R_EDGE - L);

    const splitVal = param === "rz" ? RZ_PREF_MAX : RA_PREF_MAX;
    const xSplit = mapX(splitVal);
    const activeVal = param === "rz" ? pair.rz : pair.ra;
    const xCur = mapX(activeVal);
    const activeColor = param === "rz" ? "var(--shaft-color)" : "var(--hole-color)";

    const ticks = series.map((v) => {
      const x = mapX(v);
      const isCur = Math.abs(v - activeVal) < 1e-6;
      const lbl = R.fmtRoughUm(v);
      return `
        <g class="scale-tick" data-rval="${v}" role="button" tabindex="0" aria-label="${param === "rz" ? "Rz" : "Ra"} ${lbl} мкм">
          <circle cx="${x.toFixed(1)}" cy="26" r="14" fill="transparent" />
          <line x1="${x.toFixed(1)}" y1="${isCur ? "18" : "21"}" x2="${x.toFixed(1)}" y2="${isCur ? "33" : "30"}" stroke="${isCur ? activeColor : "var(--border-strong)"}" stroke-width="${isCur ? "2.4" : "1.2"}" />
          <text x="${x.toFixed(1)}" y="45" text-anchor="middle" fill="${isCur ? activeColor : "var(--text-muted)"}" font-size="${isCur ? "10" : "8.6"}" font-family="var(--font-mono)" font-weight="${isCur ? "800" : "600"}">${lbl}</text>
        </g>
      `;
    }).join("");

    svg.innerHTML = `
      <rect x="${L}" y="22" width="${(xSplit - L).toFixed(1)}" height="8" rx="2" fill="var(--hole-bg)" stroke="var(--hole-color)" stroke-width="0.7" opacity="0.75" />
      <rect x="${xSplit.toFixed(1)}" y="22" width="${(R_EDGE - xSplit).toFixed(1)}" height="8" rx="2" fill="var(--shaft-bg)" stroke="var(--shaft-color)" stroke-width="0.7" opacity="0.75" />
      <text x="${((L + xSplit) / 2).toFixed(1)}" y="14" text-anchor="middle" fill="var(--hole-color)" font-size="8.2" font-family="var(--font-sans)" font-weight="700">предпочт. Ra</text>
      <text x="${((xSplit + R_EDGE) / 2).toFixed(1)}" y="14" text-anchor="middle" fill="var(--shaft-color)" font-size="8.2" font-family="var(--font-sans)" font-weight="700">предпочт. Rz</text>
      ${ticks}
      <circle cx="${xCur.toFixed(1)}" cy="26" r="5" fill="${activeColor}" stroke="var(--surface)" stroke-width="1.8" pointer-events="none" />
    `;
  }

  function syncFocusClasses() {
    const cur = effectiveFocus();
    document.querySelectorAll("#band-roughness .rough-card[data-rfocus]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.rfocus === cur);
      el.setAttribute("aria-pressed", String(el.dataset.rfocus === activeFocus));
    });
  }

  function clearRoughness() {
    const rangeLabel = `1–${ROUGH_MAX} мкм`;
    document.getElementById("rough-pref-badge").textContent = rangeLabel;
    document.getElementById("rough-pref-badge").className = "fit-pill fit-interference";
    const prefMob = document.getElementById("rough-pref-mobile");
    if (prefMob) {
      prefMob.textContent = rangeLabel;
      prefMob.className = "fit-pill fit-interference rough-title-pill";
    }
    document.getElementById("rough-ra-val").textContent = "—";
    document.getElementById("rough-ra-mm").textContent = "—";
    document.getElementById("rough-ra-note").textContent = "Введите положительное число";
    document.getElementById("rough-rz-val").textContent = "—";
    document.getElementById("rough-rz-mm").textContent = "—";
    document.getElementById("rough-rz-note").textContent = "Введите положительное число";
    const svg = document.getElementById("rough-svg");
    if (svg) svg.innerHTML = "";
    const sc = document.getElementById("rough-scale-svg");
    if (sc) sc.innerHTML = "";
  }

  function updateRoughness() {
    const param = state.roughParam === "rz" ? "rz" : "ra";
    const val = state.roughValue;

    document.querySelectorAll("#rough-param-toggle button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.rparam === param);
    });
    document.getElementById("rough-picker-label").textContent = param === "rz" ? "Rz" : "Ra";
    document.getElementById("rough-input-label").textContent = param === "rz" ? "Rz" : "Ra";

    const pair = R.computePair(param, val);
    if (!pair) {
      clearRoughness();
      return;
    }

    const prefBadge = document.getElementById("rough-pref-badge");
    const prefMob = document.getElementById("rough-pref-mobile");
    if (pair.preferred === "ra") {
      prefBadge.className = "fit-pill fit-clearance";
      prefBadge.innerHTML = 'ПРЕДПОЧТ.&nbsp;<span class="param-case">Ra</span>';
      if (prefMob) {
        prefMob.className = "fit-pill fit-clearance rough-title-pill";
        prefMob.innerHTML = 'ПРЕДПОЧТ.&nbsp;<span class="param-case">Ra</span>';
      }
    } else {
      prefBadge.className = "fit-pill fit-transition";
      prefBadge.innerHTML = 'ПРЕДПОЧТ.&nbsp;<span class="param-case">Rz</span>';
      if (prefMob) {
        prefMob.className = "fit-pill fit-transition rough-title-pill";
        prefMob.innerHTML = 'ПРЕДПОЧТ.&nbsp;<span class="param-case">Rz</span>';
      }
    }

    const raPrefix = param === "ra" ? "" : "≈ ";
    const rzPrefix = param === "rz" ? "" : "≈ ";
    document.getElementById("rough-ra-val").innerHTML = `${raPrefix}${R.fmtRoughUm(pair.ra)} <span class="unit">мкм</span>`;
    document.getElementById("rough-ra-mm").textContent = `${raPrefix}${R.fmtRoughMm(pair.ra)} мм`;
    document.getElementById("rough-ra-note").textContent = param === "ra"
      ? (pair.isStandard ? "стандартный ряд ГОСТ\u00A02789\u201173" : `ближ. по ряду: ${R.fmtRoughUm(pair.raStd)} мкм`)
      : `диап. ${R.fmtRoughUm(pair.raLow)}–${R.fmtRoughUm(pair.raHigh)} мкм (ряд: ${R.fmtRoughUm(pair.raStd)})`;

    document.getElementById("rough-rz-val").innerHTML = `${rzPrefix}${R.fmtRoughUm(pair.rz)} <span class="unit">мкм</span>`;
    document.getElementById("rough-rz-mm").textContent = `${rzPrefix}${R.fmtRoughMm(pair.rz)} мм`;
    document.getElementById("rough-rz-note").textContent = param === "rz"
      ? (pair.isStandard ? "стандартный ряд ГОСТ\u00A02789\u201173" : `ближ. по ряду: ${R.fmtRoughUm(pair.rzStd)} мкм`)
      : `диап. ${R.fmtRoughUm(pair.rzLow)}–${R.fmtRoughUm(pair.rzHigh)} мкм (ряд: ${R.fmtRoughUm(pair.rzStd)})`;

    renderProfileSVG(pair);
    renderScaleSVG(pair);
    syncFocusClasses();
  }

  function closeSeriesPicker() {
    if (!seriesOpen) return;
    seriesOpen = false;
    document.getElementById("picker-backdrop").hidden = true;
    document.getElementById("rough-popover").hidden = true;
    const btn = document.getElementById("btn-rough-picker");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function repositionSeriesPicker() {
    if (!seriesOpen) return;
    positionPopover(document.getElementById("rough-popover"), document.getElementById("btn-rough-picker"), 340);
  }

  function openSeriesPicker() {
    if (seriesOpen) {
      closeSeriesPicker();
      return;
    }
    if (onBeforeOpenPicker) onBeforeOpenPicker();

    seriesOpen = true;
    const param = state.roughParam === "rz" ? "rz" : "ra";
    const series = param === "rz" ? R.RZ_SERIES : R.RA_SERIES;
    const cur = state.roughValue;

    const pop = document.getElementById("rough-popover");
    pop.classList.toggle("is-hole", param === "ra");
    pop.classList.toggle("is-shaft", param === "rz");
    document.getElementById("rough-popover-title").textContent = param === "rz" ? "Ряд Rz · ГОСТ 2789-73 (мкм)" : "Ряд Ra · ГОСТ 2789-73 (мкм)";
    document.getElementById("rough-popover-body").innerHTML = `
      <div class="popover-grid">
        ${series.map((v) => {
          const isAct = Math.abs(v - cur) < 1e-6;
          return `<button type="button" class="popover-opt ${isAct ? "active" : ""}" role="option" aria-selected="${isAct}" data-rval="${v}">${R.fmtRoughUm(v)}</button>`;
        }).join("")}
      </div>
    `;

    document.getElementById("btn-rough-picker").setAttribute("aria-expanded", "true");
    document.getElementById("picker-backdrop").hidden = false;
    pop.hidden = false;
    repositionSeriesPicker();
  }

  function stepValue(delta) {
    const param = state.roughParam === "rz" ? "rz" : "ra";
    const next = R.stepRoughValue(param, state.roughValue, delta);
    state.roughValue = next;
    document.getElementById("input-rough").value = R.fmtRoughUm(next);
    updateRoughness();
    if (lastOnSave) lastOnSave();
  }

  function setValue(val) {
    state.roughValue = val;
    document.getElementById("input-rough").value = R.fmtRoughUm(val);
    updateRoughness();
    if (lastOnSave) lastOnSave();
  }

  function bindEvents(onSave) {
    lastOnSave = onSave;
    const input = document.getElementById("input-rough");

    input.addEventListener("input", (e) => {
      state.roughValue = R.parseRoughValue(e.target.value);
      updateRoughness();
      if (lastOnSave) lastOnSave();
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        stepValue(1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepValue(-1);
      }
    });

    document.getElementById("btn-rough-dec").addEventListener("click", () => stepValue(-1));
    document.getElementById("btn-rough-inc").addEventListener("click", () => stepValue(1));

    document.getElementById("rough-param-toggle").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-rparam]");
      if (!btn) return;
      const nextParam = btn.dataset.rparam;
      if (nextParam === state.roughParam) return;
      const pair = R.computePair(state.roughParam, state.roughValue);
      state.roughParam = nextParam;
      const nextVal = pair ? (nextParam === "rz" ? pair.rzStd : pair.raStd) : (nextParam === "rz" ? 6.3 : 1.6);
      setValue(nextVal);
    });

    document.getElementById("btn-rough-picker").addEventListener("click", openSeriesPicker);
    document.getElementById("btn-rough-popover-close").addEventListener("click", closeSeriesPicker);

    document.getElementById("rough-popover-body").addEventListener("click", (e) => {
      const btn = e.target.closest(".popover-opt[data-rval]");
      if (!btn) return;
      closeSeriesPicker();
      setValue(parseFloat(btn.dataset.rval));
    });

    const scaleSvg = document.getElementById("rough-scale-svg");
    scaleSvg.addEventListener("click", (e) => {
      const tick = e.target.closest(".scale-tick[data-rval]");
      if (!tick) return;
      setValue(parseFloat(tick.dataset.rval));
    });
    scaleSvg.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tick = e.target.closest(".scale-tick[data-rval]");
      if (!tick) return;
      e.preventDefault();
      setValue(parseFloat(tick.dataset.rval));
    });

    // Подсветка Ra / Rz на профиле при наведении/клике
    const cardsWrap = document.getElementById("rough-cards");
    cardsWrap.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(".rough-card[data-rfocus]");
      if (!card || previewFocus === card.dataset.rfocus) return;
      previewFocus = card.dataset.rfocus;
      updateRoughness();
    });
    cardsWrap.addEventListener("pointerleave", () => {
      if (previewFocus === null) return;
      previewFocus = null;
      updateRoughness();
    });
    cardsWrap.addEventListener("click", (e) => {
      const card = e.target.closest(".rough-card[data-rfocus]");
      if (!card) return;
      activeFocus = activeFocus === card.dataset.rfocus ? null : card.dataset.rfocus;
      previewFocus = null;
      updateRoughness();
    });
    cardsWrap.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".rough-card[data-rfocus]");
      if (!card) return;
      e.preventDefault();
      activeFocus = activeFocus === card.dataset.rfocus ? null : card.dataset.rfocus;
      previewFocus = null;
      updateRoughness();
    });
  }

  function handleResize() {
    repositionSeriesPicker();
    const nowMobile = isMobilePortrait();
    if (nowMobile !== lastIsMobile) {
      lastIsMobile = nowMobile;
      if (state.module === "roughness") updateRoughness();
    }
  }

  function syncInputFromState() {
    document.getElementById("input-rough").value = R.fmtRoughUm(state.roughValue);
  }

  function renderWideProfileInto(svgEl) {
    const param = state.roughParam === "rz" ? "rz" : "ra";
    const pair = R.computePair(param, state.roughValue);
    if (!pair || !svgEl) return false;
    renderProfileSVG(pair, svgEl, true);
    return true;
  }

export function isSeriesPickerOpen() { return seriesOpen; }
export { bindEvents, updateRoughness, renderWideProfileInto, syncInputFromState, closeSeriesPicker, handleResize };
