/**
 * Интерактивная инженерная SVG-схема полей допусков и посадки (ГОСТ 25347-82):
 * - вертикальная шкала мкм с круглым шагом и сеткой;
 * - штриховка вала и риска «середины» внутри каждого поля;
 * - явная визуализация зазора (Smin/Smax), натяга (Nmin/Nmax) или перекрытия;
 * - формула расчёта прямо в схеме и подсветка причинного перехода при наведении/нажатии на плитку;
 * - автоматический разрыв оси (≈) для далёких пар (например, H6/a11).
 */
window.GOST = window.GOST || {};

GOST.svg = (function () {
  const { fmtUm, fmtAbsUm } = GOST.calc;

  const VW = 460;
  const VH = 196;
  const AXIS_X = 50;
  const PLOT_R = 450;
  const TOP_Y = 26;
  const BOT_Y = 172;
  const HOLE_X = 72;
  const BAR_W = 104;
  const HOLE_R = HOLE_X + BAR_W; // 176
  const CENTER_X = 211;
  const SHAFT_X = 246;
  const SHAFT_R = SHAFT_X + BAR_W; // 350
  const HALO = 'paint-order="stroke" stroke="var(--surface-3)" stroke-width="3.5" stroke-linejoin="round"';

  function niceStep(span, targetTicks) {
    const safeSpan = Math.max(span, 1);
    const raw = safeSpan / Math.max(targetTicks, 1);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    let factor = 1;
    if (norm <= 1) factor = 1;
    else if (norm <= 2) factor = 2;
    else if (norm <= 2.5) factor = 2.5;
    else if (norm <= 5) factor = 5;
    else factor = 10;
    return factor * mag;
  }

  function buildTicks(minVal, maxVal, targetCount) {
    const span = Math.max(maxVal - minVal, 1);
    const step = niceStep(span, targetCount);
    const start = Math.ceil((minVal - 1e-9) / step) * step;
    const end = Math.floor((maxVal + 1e-9) / step) * step;
    const ticks = [];
    for (let v = start; v <= end + 1e-9; v += step) {
      const clean = Math.abs(v) < 1e-9 ? 0 : Math.round(v * 100) / 100;
      ticks.push(clean);
    }
    if (!ticks.includes(0) && minVal <= 0 && maxVal >= 0) {
      ticks.push(0);
      ticks.sort((a, b) => a - b);
    }
    return ticks;
  }

  function fmtSub(val) {
    if (val === 0) return "0";
    return `(${fmtUm(val)})`;
  }

  function buildLayout(hEs, hEi, sEs, sEi) {
    const allVals = [0, hEs, hEi, sEs, sEi];
    const gMin = Math.min(...allVals);
    const gMax = Math.max(...allVals);
    const totalSpan = Math.max(gMax - gMin, 10);
    const holeTol = Math.max(hEs - hEi, 0);
    const shaftTol = Math.max(sEs - sEi, 0);
    const maxTol = Math.max(holeTol, shaftTol, 1);
    const minTol = Math.min(holeTol, shaftTol, maxTol);

    const holeCluster = [0, hEs, hEi];
    const shaftCluster = [0, sEs, sEi];
    const holeLo = Math.min(...holeCluster);
    const holeHi = Math.max(...holeCluster);
    const shaftLo = Math.min(...shaftCluster);
    const shaftHi = Math.max(...shaftCluster);

    let breakInfo = null;
    if (sEs < holeLo) {
      const gap = holeLo - sEs;
      if (gap > maxTol * 1.4 && (minTol / totalSpan) < 0.14) {
        breakInfo = { upperVals: [0, hEs, hEi], lowerVals: [sEs, sEi], gap };
      }
    } else if (sEi > holeHi) {
      const gap = sEi - holeHi;
      if (gap > maxTol * 1.4 && (minTol / totalSpan) < 0.14) {
        breakInfo = { upperVals: [sEs, sEi], lowerVals: [0, hEs, hEi], gap };
      }
    } else if (hEs < shaftLo) {
      const gap = shaftLo - hEs;
      if (gap > maxTol * 1.4 && (minTol / totalSpan) < 0.14) {
        breakInfo = { upperVals: [0, sEs, sEi], lowerVals: [hEs, hEi], gap };
      }
    } else if (hEi > shaftHi) {
      const gap = hEi - shaftHi;
      if (gap > maxTol * 1.4 && (minTol / totalSpan) < 0.14) {
        breakInfo = { upperVals: [hEs, hEi], lowerVals: [0, sEs, sEi], gap };
      }
    }

    if (!breakInfo) {
      const pad = totalSpan * 0.2;
      const minV = gMin - pad;
      const maxV = gMax + pad;
      const mapY = (v) => TOP_Y + ((maxV - v) / (maxV - minV)) * (BOT_Y - TOP_Y);
      return {
        broken: false,
        mapY,
        ticks: buildTicks(minV, maxV, 5),
        zeroY: mapY(0)
      };
    }

    const breakH = 22;
    const availH = (BOT_Y - TOP_Y) - breakH;
    const upMinRaw = Math.min(...breakInfo.upperVals);
    const upMaxRaw = Math.max(...breakInfo.upperVals);
    const loMinRaw = Math.min(...breakInfo.lowerVals);
    const loMaxRaw = Math.max(...breakInfo.lowerVals);
    const upSpanRaw = Math.max(upMaxRaw - upMinRaw, 10);
    const loSpanRaw = Math.max(loMaxRaw - loMinRaw, 10);

    const upContainsZero = breakInfo.upperVals.includes(0);
    const upBandH = Math.round(availH * (upContainsZero ? 0.48 : 0.52));
    const loBandH = availH - upBandH;
    const upTop = TOP_Y;
    const upBot = upTop + upBandH;
    const breakTop = upBot;
    const breakBot = breakTop + breakH;
    const breakMid = (breakTop + breakBot) / 2;
    const loTop = breakBot;
    const loBot = loTop + loBandH;

    const upPad = upSpanRaw * 0.22;
    const loPad = loSpanRaw * 0.22;
    const upMin = upMinRaw - upPad;
    const upMax = upMaxRaw + upPad;
    const loMin = loMinRaw - loPad;
    const loMax = loMaxRaw + loPad;

    const upSet = new Set(breakInfo.upperVals);
    const mapUp = (v) => upTop + ((upMax - v) / (upMax - upMin)) * (upBot - upTop);
    const mapLo = (v) => loTop + ((loMax - v) / (loMax - loMin)) * (loBot - loTop);
    const mapY = (v) => (v >= upMinRaw - 1e-6 || (upSet.has(0) && v === 0)) ? mapUp(v) : mapLo(v);

    return {
      broken: true,
      mapY,
      upTicks: buildTicks(upMin, upMax, 3).filter((t) => t >= upMin && t <= upMax),
      loTicks: buildTicks(loMin, loMax, 3).filter((t) => t >= loMin && t <= loMax),
      zeroY: upContainsZero ? mapUp(0) : mapLo(0),
      breakTop,
      breakBot,
      breakMid,
      breakGap: breakInfo.gap
    };
  }

  function nudgeAwayFromZero(y, zeroY, isTop) {
    if (isTop) {
      if (y > zeroY - 12 && y < zeroY + 4) return zeroY - 5;
      return y;
    }
    if (y > zeroY + 1 && y < zeroY + 14) return zeroY + 14;
    return y;
  }

  function dimClass(focus, allowed) {
    if (!focus) return "";
    return allowed.includes(focus) ? "" : " svg-dim";
  }

  function renderZone(opts, focus) {
    const { x, width, top, bot, bg, color, hatch, upper, lower, label, zeroY, side } = opts;
    const rawH = Math.max(bot - top, 0);
    const clamped = rawH < 5;
    const drawH = clamped ? 5 : rawH;
    const drawTop = clamped ? (top + bot) / 2 - 2.5 : top;
    const drawBot = drawTop + drawH;
    const cx = x + width / 2;
    const midY = (drawTop + drawBot) / 2;
    const itVal = Math.abs(upper - lower);

    const showInsideLabel = drawH >= 22;
    const showMidline = drawH >= 15;

    const hatchLayer = hatch
      ? `<rect x="${x + 1}" y="${drawTop + 1}" width="${width - 2}" height="${Math.max(drawH - 2, 0)}" fill="url(#gost-shaft-hatch)" opacity="0.45" />`
      : "";

    const midLayer = showMidline
      ? `<line x1="${x + 3}" y1="${midY}" x2="${x + width - 3}" y2="${midY}" stroke="${color}" stroke-width="${focus === "mean" ? "1.8" : "1"}" stroke-dasharray="3,2.5" opacity="${focus === "mean" ? "1" : "0.65"}" />`
      : "";

    const labelEl = showInsideLabel
      ? `<text x="${cx}" y="${midY + 4.8}" text-anchor="middle" fill="${color}" font-size="14.5" font-family="var(--font-mono)" font-weight="800" ${HALO}>${label}</text>`
      : `<text x="${cx}" y="${Math.max(12, drawTop - 18)}" text-anchor="middle" fill="${color}" font-size="11.5" font-family="var(--font-mono)" font-weight="800" ${HALO}>${label}</text>`;

    const topLabelY = nudgeAwayFromZero(drawTop - 5.5, zeroY, true);
    const botLabelY = nudgeAwayFromZero(drawBot + 12.5, zeroY, false);

    // Подсветка конкретной границы (ES/EI/es/ei) в зависимости от выбранной плитки
    const topHot =
      (side === "hole" && (focus === "sMax" || focus === "nMin")) ||
      (side === "shaft" && (focus === "nMax" || focus === "sMin"));
    const botHot =
      (side === "hole" && (focus === "nMax" || focus === "sMin")) ||
      (side === "shaft" && (focus === "sMax" || focus === "nMin"));
    const hotColorTop = side === "hole"
      ? (focus === "nMin" ? "var(--interference)" : "var(--clearance)")
      : (focus === "sMin" ? "var(--clearance)" : "var(--interference)");
    const hotColorBot = side === "hole"
      ? (focus === "sMin" ? "var(--clearance)" : "var(--interference)")
      : (focus === "nMin" ? "var(--interference)" : "var(--clearance)");

    const edgeHighlight = `
      ${topHot ? `<line x1="${x - 2}" y1="${drawTop}" x2="${x + width + 2}" y2="${drawTop}" stroke="${hotColorTop}" stroke-width="3.2" stroke-linecap="round" />` : ""}
      ${botHot ? `<line x1="${x - 2}" y1="${drawBot}" x2="${x + width + 2}" y2="${drawBot}" stroke="${hotColorBot}" stroke-width="3.2" stroke-linecap="round" />` : ""}
    `;

    // IT внутри поля при фокусе на «Допуск» (только если поле достаточно высокое)
    const tolTag = (focus === "tol" && drawH >= 42)
      ? `<text x="${cx}" y="${drawBot - 5.5}" text-anchor="middle" fill="${color}" font-size="9" font-family="var(--font-mono)" font-weight="800" ${HALO}>IT ${fmtAbsUm(itVal)}</text>`
      : "";

    const topDim = (focus && focus !== "tol" && !topHot) ? ' opacity="0.35"' : "";
    const botDim = (focus && focus !== "tol" && !botHot) ? ' opacity="0.35"' : "";

    return {
      clamped,
      drawTop,
      drawBot,
      midY,
      markup: `
        <g class="svg-part">
          <rect x="${x}" y="${drawTop}" width="${width}" height="${drawH}" rx="2" fill="${bg}" stroke="${color}" stroke-width="${focus === "tol" ? "2.8" : "2"}" opacity="${focus === "mean" ? "0.62" : "1"}" />
          ${hatchLayer}
          ${midLayer}
          ${edgeHighlight}
          <text x="${cx}" y="${topLabelY}" text-anchor="middle" fill="${color}" font-size="11.5" font-family="var(--font-mono)" font-weight="700" ${HALO}${topDim}>${fmtUm(upper)}</text>
          <text x="${cx}" y="${botLabelY}" text-anchor="middle" fill="${color}" font-size="11.5" font-family="var(--font-mono)" font-weight="700" ${HALO}${botDim}>${fmtUm(lower)}</text>
          ${labelEl}
          ${tolTag}
        </g>
      `
    };
  }

  function renderBracket(x, yTop, yBot, color, markerId, labelTitle, labelValue, labelY, isBroken, breakMid) {
    const top = Math.min(yTop, yBot);
    const bot = Math.max(yTop, yBot);
    const h = bot - top;
    const mid = (top + bot) / 2;
    const txtY = labelY !== undefined ? labelY : mid;
    const useArrows = h >= 14;

    const lineMarkup = isBroken
      ? `<line x1="${x}" y1="${top}" x2="${x}" y2="${breakMid - 5}" stroke="${color}" stroke-width="1.35" />
         <line x1="${x}" y1="${breakMid + 5}" x2="${x}" y2="${bot}" stroke="${color}" stroke-width="1.35" />
         <path d="M ${x - 3.5} ${breakMid - 2} l 7 -3 M ${x - 3.5} ${breakMid + 5} l 7 -3" stroke="${color}" stroke-width="1.2" fill="none" />`
      : `<line x1="${x}" y1="${top}" x2="${x}" y2="${bot}" stroke="${color}" stroke-width="1.35" ${useArrows ? `marker-start="url(#${markerId})" marker-end="url(#${markerId})"` : ""} />`;

    return `
      <line x1="${x - 5}" y1="${top}" x2="${x + 4}" y2="${top}" stroke="${color}" stroke-width="1.15" />
      <line x1="${x - 5}" y1="${bot}" x2="${x + 4}" y2="${bot}" stroke="${color}" stroke-width="1.15" />
      ${lineMarkup}
      <text x="${x + 8}" y="${txtY - 1.5}" text-anchor="start" fill="${color}" font-size="9.5" font-family="var(--font-sans)" font-weight="800" ${HALO}>${labelTitle}</text>
      <text x="${x + 8}" y="${txtY + 10}" text-anchor="start" fill="${color}" font-size="11" font-family="var(--font-mono)" font-weight="800" ${HALO}>${labelValue}</text>
    `;
  }

  function renderMeanOverlay(hEs, hEi, sEs, sEi, layout, holeBox, shaftBox, focus) {
    if (focus !== "mean") return "";
    const hMid = (hEs + hEi) / 2;
    const sMid = (sEs + sEi) / 2;
    const diff = (hMid - sMid) === 0 ? 0 : (hMid - sMid);
    const yH = layout.mapY(hMid);
    const yS = layout.mapY(sMid);
    const top = Math.min(yH, yS);
    const bot = Math.max(yH, yS);
    const mid = layout.broken ? layout.breakMid : (top + bot) / 2;
    const color = diff >= 0 ? "var(--clearance)" : "var(--interference)";
    const bg = diff >= 0 ? "var(--clearance-bg)" : "var(--interference-bg)";
    const marker = diff >= 0 ? "gost-arrow-green" : "gost-arrow-red";
    const gapH = bot - top;

    return `
      <g class="svg-extra is-shown">
        <line x1="${HOLE_X}" y1="${yH}" x2="${CENTER_X + 10}" y2="${yH}" stroke="var(--hole-color)" stroke-width="1.35" stroke-dasharray="3,2" />
        <line x1="${CENTER_X - 10}" y1="${yS}" x2="${SHAFT_R}" y2="${yS}" stroke="var(--shaft-color)" stroke-width="1.35" stroke-dasharray="3,2" />
        <circle cx="${HOLE_R}" cy="${yH}" r="2.8" fill="var(--hole-color)" />
        <circle cx="${SHAFT_X}" cy="${yS}" r="2.8" fill="var(--shaft-color)" />
        ${diff === 0
          ? `<circle cx="${CENTER_X}" cy="${yH}" r="3.5" fill="var(--primary)" />`
          : `<line x1="${CENTER_X}" y1="${top}" x2="${CENTER_X}" y2="${bot}" stroke="${color}" stroke-width="1.6" ${gapH >= 20 ? `marker-start="url(#${marker})" marker-end="url(#${marker})"` : ""} />`
        }
        <rect x="${CENTER_X - 24}" y="${mid - 10.5}" width="48" height="21" rx="3" fill="${bg}" stroke="${color}" stroke-width="1.1" />
        <text x="${CENTER_X}" y="${mid - 1}" text-anchor="middle" fill="${color}" font-size="8" font-family="var(--font-sans)" font-weight="800">ср.</text>
        <text x="${CENTER_X}" y="${mid + 8}" text-anchor="middle" fill="${color}" font-size="9.5" font-family="var(--font-mono)" font-weight="800">${fmtUm(Math.abs(diff))}</text>
      </g>
    `;
  }

  function renderFormulaBar(hEs, hEi, sEs, sEi, focus) {
    const sMax = (hEs - sEi) === 0 ? 0 : (hEs - sEi);
    const sMin = (hEi - sEs) === 0 ? 0 : (hEi - sEs);
    const hMid = (hEs + hEi) / 2;
    const sMid = (sEs + sEi) / 2;
    const mean = (hMid - sMid) === 0 ? 0 : (hMid - sMid);
    const hTol = hEs - hEi;
    const sTol = sEs - sEi;
    const fTol = hTol + sTol;

    let text = "";
    let color = "var(--text-muted)";

    if (focus === "sMax") {
      color = "var(--clearance)";
      text = `Smax = ES − ei = ${fmtUm(hEs)} − ${fmtSub(sEi)} = ${fmtUm(sMax)} мкм`;
    } else if (focus === "sMin") {
      color = "var(--clearance)";
      text = `Smin = EI − es = ${fmtUm(hEi)} − ${fmtSub(sEs)} = ${fmtUm(sMin)} мкм`;
    } else if (focus === "nMax") {
      const nMax = -sMin === 0 ? 0 : -sMin;
      color = "var(--interference)";
      text = `Nmax = es − EI = ${fmtUm(sEs)} − ${fmtSub(hEi)} = ${fmtUm(nMax)} мкм`;
    } else if (focus === "nMin") {
      const nMin = -sMax === 0 ? 0 : -sMax;
      color = "var(--interference)";
      text = `Nmin = ei − ES = ${fmtUm(sEi)} − ${fmtSub(hEs)} = ${fmtUm(nMin)} мкм`;
    } else if (focus === "mean") {
      color = mean >= 0 ? "var(--clearance)" : "var(--interference)";
      const kind = mean >= 0 ? "зазор" : "натяг";
      text = `Ср. = ${fmtUm(hMid)} − ${fmtSub(sMid)} = ${fmtUm(Math.abs(mean))} мкм (${kind})`;
    } else if (focus === "tol") {
      color = "var(--text)";
      text = `Допуск = ITотв + ITвал = ${hTol} + ${sTol} = ${fTol} мкм`;
    } else if (sMin >= 0) {
      return `
        <text x="${PLOT_R}" y="13" text-anchor="end" font-size="8.8" font-family="var(--font-sans)" font-weight="700" fill="var(--clearance)">
          Smin = EI − es  ·  Smax = ES − ei
        </text>
      `;
    } else if (sMax <= 0) {
      return `
        <text x="${PLOT_R}" y="13" text-anchor="end" font-size="8.8" font-family="var(--font-sans)" font-weight="700" fill="var(--interference)">
          Nmin = ei − ES  ·  Nmax = es − EI
        </text>
      `;
    } else {
      return `
        <text x="${PLOT_R}" y="13" text-anchor="end" font-size="8.8" font-family="var(--font-sans)" font-weight="700">
          <tspan fill="var(--clearance)">Smax = ES − ei</tspan>
          <tspan fill="var(--text-muted)">  ·  </tspan>
          <tspan fill="var(--interference)">Nmax = es − EI</tspan>
        </text>
      `;
    }

    return `<text x="${PLOT_R}" y="13" text-anchor="end" fill="${color}" font-size="9.5" font-family="var(--font-mono)" font-weight="800">${text}</text>`;
  }

  function renderGapFit(opts) {
    const {
      focus, minKey, maxKey, minVal, maxVal,
      minLabel, maxLabel, color, bg, markerId,
      holeInnerY, shaftInnerY, outerTopY, outerBotY,
      holeOuterFirst, broken, breakMid
    } = opts;
    const gapTop = Math.min(holeInnerY, shaftInnerY);
    const gapBot = Math.max(holeInnerY, shaftInnerY);
    const gapH = gapBot - gapTop;
    const gapMid = broken ? breakMid : (gapTop + gapBot) / 2;
    const useCenterArrows = broken || gapH >= 28;

    const centerMarkup = minVal === 0
      ? `<g class="svg-part${dimClass(focus, [minKey])}">
           <line x1="${HOLE_R}" y1="${holeInnerY}" x2="${SHAFT_X}" y2="${shaftInnerY}" stroke="${color}" stroke-width="1.5" stroke-dasharray="3,2" />
           <circle cx="${CENTER_X}" cy="${holeInnerY}" r="3" fill="${color}" />
           <text x="${CENTER_X}" y="${holeInnerY - 7}" text-anchor="middle" fill="${color}" font-size="9.5" font-family="var(--font-mono)" font-weight="800" ${HALO}>${minLabel} 0</text>
         </g>`
      : `<g class="svg-part${dimClass(focus, [minKey])}">
           <line x1="${HOLE_R}" y1="${holeInnerY}" x2="${CENTER_X + 10}" y2="${holeInnerY}" stroke="${color}" stroke-width="1" stroke-dasharray="2.5,2.5" opacity="0.8" />
           <line x1="${CENTER_X - 10}" y1="${shaftInnerY}" x2="${SHAFT_X}" y2="${shaftInnerY}" stroke="${color}" stroke-width="1" stroke-dasharray="2.5,2.5" opacity="0.8" />
           <line x1="${CENTER_X}" y1="${gapTop}" x2="${CENTER_X}" y2="${gapBot}" stroke="${color}" stroke-width="1.5" ${useCenterArrows ? `marker-start="url(#${markerId})" marker-end="url(#${markerId})"` : ""} />
           <rect x="${CENTER_X - 23}" y="${gapMid - 10.5}" width="46" height="21" rx="3" fill="${bg}" stroke="${color}" stroke-width="1" />
           <text x="${CENTER_X}" y="${gapMid - 1}" text-anchor="middle" fill="${color}" font-size="8" font-family="var(--font-sans)" font-weight="800">${minLabel}</text>
           <text x="${CENTER_X}" y="${gapMid + 8}" text-anchor="middle" fill="${color}" font-size="9.5" font-family="var(--font-mono)" font-weight="800">${fmtUm(minVal)}</text>
         </g>`;

    const xTopStart = holeOuterFirst ? HOLE_R : SHAFT_R;
    const xBotStart = holeOuterFirst ? SHAFT_R : HOLE_R;
    const isMaxHot = focus === maxKey;
    const rightMarkup = `
      <g class="svg-part${dimClass(focus, [maxKey])}">
        <line x1="${xTopStart}" y1="${outerTopY}" x2="366" y2="${outerTopY}" stroke="${color}" stroke-width="${isMaxHot ? "1.35" : "0.9"}" stroke-dasharray="2,3" opacity="${isMaxHot ? "0.95" : "0.45"}" />
        <line x1="${xBotStart}" y1="${outerBotY}" x2="366" y2="${outerBotY}" stroke="${color}" stroke-width="${isMaxHot ? "1.35" : "0.9"}" stroke-dasharray="2,3" opacity="${isMaxHot ? "0.95" : "0.45"}" />
        ${renderBracket(
          372,
          outerTopY,
          outerBotY,
          color,
          markerId,
          maxLabel,
          fmtUm(maxVal),
          Math.min(Math.max((outerTopY + outerBotY) / 2, TOP_Y + 10), BOT_Y - 10),
          broken && Math.min(outerTopY, outerBotY) < breakMid && Math.max(outerTopY, outerBotY) > breakMid,
          breakMid
        )}
      </g>
    `;
    return centerMarkup + rightMarkup;
  }

  function renderFitAnnotation(hEs, hEi, sEs, sEi, layout, focus) {
    const sMax = (hEs - sEi) === 0 ? 0 : (hEs - sEi);
    const sMin = (hEi - sEs) === 0 ? 0 : (hEi - sEs);
    const broken = layout.broken;
    const breakMid = layout.breakMid || 0;

    // 1. Посадка с зазором
    if (sMin >= 0) {
      return renderGapFit({
        focus,
        minKey: "sMin",
        maxKey: "sMax",
        minVal: sMin,
        maxVal: sMax,
        minLabel: "Smin",
        maxLabel: "Smax",
        color: "var(--clearance)",
        bg: "var(--clearance-bg)",
        markerId: "gost-arrow-green",
        holeInnerY: layout.mapY(hEi),
        shaftInnerY: layout.mapY(sEs),
        outerTopY: layout.mapY(hEs),
        outerBotY: layout.mapY(sEi),
        holeOuterFirst: true,
        broken,
        breakMid
      });
    }

    // 2. Посадка с натягом
    if (sMax <= 0) {
      return renderGapFit({
        focus,
        minKey: "nMin",
        maxKey: "nMax",
        minVal: -sMax === 0 ? 0 : -sMax,
        maxVal: -sMin === 0 ? 0 : -sMin,
        minLabel: "Nmin",
        maxLabel: "Nmax",
        color: "var(--interference)",
        bg: "var(--interference-bg)",
        markerId: "gost-arrow-red",
        holeInnerY: layout.mapY(hEs),
        shaftInnerY: layout.mapY(sEi),
        outerTopY: layout.mapY(sEs),
        outerBotY: layout.mapY(hEi),
        holeOuterFirst: false,
        broken,
        breakMid
      });
    }

    // 3. Переходная посадка
    const nMax = -sMin;
    const ovTopVal = Math.min(hEs, sEs);
    const ovBotVal = Math.max(hEi, sEi);
    const ovTop = layout.mapY(ovTopVal);
    const ovBot = layout.mapY(ovBotVal);
    const ovH = Math.max(ovBot - ovTop, 2);

    const overlapMarkup = `
      <g class="svg-part${focus ? " svg-dim" : ""}">
        <rect x="${HOLE_R}" y="${ovTop}" width="${SHAFT_X - HOLE_R}" height="${ovH}" fill="var(--transition-bg)" opacity="0.88" stroke="var(--transition)" stroke-width="1" stroke-dasharray="3,2" />
        ${ovH >= 20 ? `<text x="${CENTER_X}" y="${(ovTop + ovBot) / 2 + 3.2}" text-anchor="middle" fill="var(--transition)" font-size="8.5" font-family="var(--font-sans)" font-weight="800" letter-spacing="0.02em">ПЕРЕКР.</text>` : ""}
      </g>
    `;

    const sTopY = layout.mapY(hEs);
    const sBotY = layout.mapY(sEi);
    const nTopY = layout.mapY(sEs);
    const nBotY = layout.mapY(hEi);

    let sLabelY = Math.min(sTopY + 14, (sTopY + sBotY) / 2 - 4);
    let nLabelY = Math.max(nBotY - 18, (nTopY + nBotY) / 2 + 12);
    if (nLabelY + 12 > layout.zeroY && nLabelY - 9 < layout.zeroY + 4) {
      nLabelY = layout.zeroY - 16;
    }
    if (nLabelY - sLabelY < 28) {
      const mid = (sLabelY + nLabelY) / 2;
      sLabelY = Math.max(TOP_Y + 10, mid - 15);
      nLabelY = Math.min(BOT_Y - 8, mid + 15);
    }
    sLabelY = Math.max(TOP_Y + 10, Math.min(BOT_Y - 36, sLabelY));
    nLabelY = Math.max(sLabelY + 28, Math.min(BOT_Y - 8, nLabelY));
    if (nLabelY + 12 > layout.zeroY && nLabelY - 9 < layout.zeroY + 4 && layout.zeroY - 16 >= sLabelY + 26) {
      nLabelY = layout.zeroY - 16;
    }

    const sBracket = `
      <g class="svg-part${dimClass(focus, ["sMax"])}">
        <line x1="${HOLE_R}" y1="${sTopY}" x2="366" y2="${sTopY}" stroke="var(--clearance)" stroke-width="${focus === "sMax" ? "1.4" : "0.9"}" stroke-dasharray="2,3" opacity="${focus === "sMax" ? "0.95" : "0.4"}" />
        <line x1="${SHAFT_R}" y1="${sBotY}" x2="366" y2="${sBotY}" stroke="var(--clearance)" stroke-width="${focus === "sMax" ? "1.4" : "0.9"}" stroke-dasharray="2,3" opacity="${focus === "sMax" ? "0.95" : "0.4"}" />
        <line x1="368" y1="${sTopY}" x2="368" y2="${sBotY}" stroke="var(--clearance)" stroke-width="${focus === "sMax" ? "1.8" : "1.35"}" marker-start="url(#gost-arrow-green)" marker-end="url(#gost-arrow-green)" />
        <line x1="363" y1="${sTopY}" x2="372" y2="${sTopY}" stroke="var(--clearance)" stroke-width="1.15" />
        <line x1="363" y1="${sBotY}" x2="372" y2="${sBotY}" stroke="var(--clearance)" stroke-width="1.15" />
        <text x="394" y="${sLabelY - 1}" text-anchor="start" fill="var(--clearance)" font-size="9" font-family="var(--font-sans)" font-weight="800" ${HALO}>Smax</text>
        <text x="394" y="${sLabelY + 10.5}" text-anchor="start" fill="var(--clearance)" font-size="11" font-family="var(--font-mono)" font-weight="800" ${HALO}>${fmtUm(sMax)}</text>
      </g>
    `;

    const nBracket = `
      <g class="svg-part${dimClass(focus, ["nMax"])}">
        <line x1="${SHAFT_R}" y1="${nTopY}" x2="381" y2="${nTopY}" stroke="var(--interference)" stroke-width="${focus === "nMax" ? "1.4" : "0.9"}" stroke-dasharray="2,3" opacity="${focus === "nMax" ? "0.95" : "0.4"}" />
        <line x1="${HOLE_R}" y1="${nBotY}" x2="381" y2="${nBotY}" stroke="var(--interference)" stroke-width="${focus === "nMax" ? "1.4" : "0.9"}" stroke-dasharray="2,3" opacity="${focus === "nMax" ? "0.95" : "0.4"}" />
        <line x1="383" y1="${nTopY}" x2="383" y2="${nBotY}" stroke="var(--interference)" stroke-width="${focus === "nMax" ? "1.8" : "1.35"}" marker-start="url(#gost-arrow-red)" marker-end="url(#gost-arrow-red)" />
        <line x1="378" y1="${nTopY}" x2="387" y2="${nTopY}" stroke="var(--interference)" stroke-width="1.15" />
        <line x1="378" y1="${nBotY}" x2="387" y2="${nBotY}" stroke="var(--interference)" stroke-width="1.15" />
        <text x="394" y="${nLabelY - 1}" text-anchor="start" fill="var(--interference)" font-size="9" font-family="var(--font-sans)" font-weight="800" ${HALO}>Nmax</text>
        <text x="394" y="${nLabelY + 10.5}" text-anchor="start" fill="var(--interference)" font-size="11" font-family="var(--font-mono)" font-weight="800" ${HALO}>${fmtUm(nMax)}</text>
      </g>
    `;

    return overlapMarkup + sBracket + nBracket;
  }

  function renderAxis(layout) {
    const drawTick = (v, y, isZero) => `
      <line x1="${AXIS_X}" y1="${y}" x2="${PLOT_R}" y2="${y}" stroke="${isZero ? "var(--text-muted)" : "var(--border)"}" stroke-width="${isZero ? "1.35" : "0.75"}" ${isZero ? 'stroke-dasharray="5,3"' : 'opacity="0.55"'} />
      <line x1="${AXIS_X - 4}" y1="${y}" x2="${AXIS_X}" y2="${y}" stroke="${isZero ? "var(--text)" : "var(--border-strong)"}" stroke-width="${isZero ? "1.5" : "1"}" />
      <text x="${AXIS_X - 7}" y="${y + 3.5}" text-anchor="end" fill="${isZero ? "var(--text)" : "var(--text-muted)"}" font-size="${isZero ? "10.5" : "9.5"}" font-family="var(--font-mono)" font-weight="${isZero ? "800" : "600"}">${fmtUm(v)}</text>
    `;

    const axisTitle = `
      <text x="${AXIS_X - 7}" y="13" text-anchor="end" fill="var(--text-muted)" font-size="9" font-family="var(--font-sans)" font-weight="700">мкм</text>
      <text x="${AXIS_X + 6}" y="13" text-anchor="start" fill="var(--text-muted)" font-size="9.5" font-family="var(--font-mono)" font-weight="700">Ø${GOST.state.diameter}</text>
    `;

    if (!layout.broken) {
      const lines = layout.ticks.map((v) => drawTick(v, layout.mapY(v), v === 0)).join("");
      return `
        ${axisTitle}
        <line x1="${AXIS_X}" y1="${TOP_Y - 4}" x2="${AXIS_X}" y2="${BOT_Y + 4}" stroke="var(--border-strong)" stroke-width="1" />
        ${lines}
      `;
    }

    const upLines = layout.upTicks.map((v) => drawTick(v, layout.mapY(v), v === 0)).join("");
    const loLines = layout.loTicks.map((v) => drawTick(v, layout.mapY(v), v === 0)).join("");
    const bTop = layout.breakTop;
    const bBot = layout.breakBot;
    const bMid = layout.breakMid;

    return `
      ${axisTitle}
      <line x1="${AXIS_X}" y1="${TOP_Y - 4}" x2="${AXIS_X}" y2="${bTop + 2}" stroke="var(--border-strong)" stroke-width="1" />
      <line x1="${AXIS_X}" y1="${bBot - 2}" x2="${AXIS_X}" y2="${BOT_Y + 4}" stroke="var(--border-strong)" stroke-width="1" />
      <path d="M ${AXIS_X - 5} ${bMid - 2} q 2.5 -3 5 0 t 5 0" fill="none" stroke="var(--text-muted)" stroke-width="1.2" />
      <path d="M ${AXIS_X - 5} ${bMid + 4} q 2.5 -3 5 0 t 5 0" fill="none" stroke="var(--text-muted)" stroke-width="1.2" />
      <line x1="${AXIS_X + 6}" y1="${bMid}" x2="${PLOT_R}" y2="${bMid}" stroke="var(--border-strong)" stroke-width="0.9" stroke-dasharray="2,4" opacity="0.55" />
      ${upLines}
      ${loLines}
    `;
  }

  function renderFitSVG(hEs, hEi, sEs, sEi, focus = null) {
    const svg = document.getElementById("fit-svg");
    if (!svg) return;

    const layout = buildLayout(hEs, hEi, sEs, sEi);

    const holeSVG = renderZone({
      x: HOLE_X,
      width: BAR_W,
      top: layout.mapY(hEs),
      bot: layout.mapY(hEi),
      bg: "var(--hole-bg)",
      color: "var(--hole-color)",
      hatch: false,
      upper: hEs,
      lower: hEi,
      label: GOST.state.hole,
      zeroY: layout.zeroY,
      side: "hole"
    }, focus);

    const shaftSVG = renderZone({
      x: SHAFT_X,
      width: BAR_W,
      top: layout.mapY(sEs),
      bot: layout.mapY(sEi),
      bg: "var(--shaft-bg)",
      color: "var(--shaft-color)",
      hatch: true,
      upper: sEs,
      lower: sEi,
      label: GOST.state.shaft,
      zeroY: layout.zeroY,
      side: "shaft"
    }, focus);

    const fitMarkup = renderFitAnnotation(hEs, hEi, sEs, sEi, layout, focus);
    const meanOverlay = renderMeanOverlay(hEs, hEi, sEs, sEi, layout, holeSVG, shaftSVG, focus);
    const formulaMarkup = renderFormulaBar(hEs, hEi, sEs, sEi, focus);
    const scaleNote = (holeSVG.clamped || shaftSVG.clamped || layout.broken)
      ? `<text x="${PLOT_R}" y="${VH - 5}" text-anchor="end" fill="var(--text-muted)" font-size="9" font-family="var(--font-sans)" font-weight="600">${layout.broken ? "разрыв оси · усл. масштаб" : "усл. масштаб"}</text>`
      : "";

    svg.innerHTML = `
      <defs>
        <pattern id="gost-shaft-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="var(--shaft-color)" stroke-width="1.35" stroke-opacity="0.4" />
        </pattern>
        <marker id="gost-arrow-green" viewBox="0 0 8 8" refX="5.5" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 2 1.2 L 6 4 L 2 6.8" fill="none" stroke="var(--clearance)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
        <marker id="gost-arrow-red" viewBox="0 0 8 8" refX="5.5" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 2 1.2 L 6 4 L 2 6.8" fill="none" stroke="var(--interference)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </marker>
      </defs>
      ${renderAxis(layout)}
      ${formulaMarkup}
      ${holeSVG.markup}
      ${shaftSVG.markup}
      ${fitMarkup}
      ${meanOverlay}
      ${scaleNote}
    `;
  }

  function clearFitSVG() {
    const svg = document.getElementById("fit-svg");
    if (svg) svg.innerHTML = "";
  }

  return {
    renderFitSVG,
    clearFitSVG
  };
})();
