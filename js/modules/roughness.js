/**
 * Данные и расчёты шероховатости поверхности по ГОСТ 2789-73 (параметры Ra и Rz).
 * Соответствие Ra ↔ Rz ориентировочное (зависит от формы профиля, типовое отношение Rz ≈ 3.2–5·Ra).
 */
window.GOST = window.GOST || {};

GOST.roughness = (function () {
  const { ROUGH_MAX, RA_PREF_MAX } = GOST.LIMITS;
  const RA_SERIES = [0.025, 0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.3, 12.5, 25, 50, 100];
  const RZ_SERIES = [0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.3, 12.5, 25, 50, 100, 200, 400];

  function parseRoughValue(raw) {
    if (typeof raw === "number") return (Number.isFinite(raw) && raw > 0 && raw <= ROUGH_MAX) ? raw : NaN;
    if (typeof raw !== "string") return NaN;
    const normalized = raw.trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(normalized)) return NaN;
    const num = parseFloat(normalized);
    return (Number.isFinite(num) && num > 0 && num <= ROUGH_MAX) ? num : NaN;
  }

  function nearestIndex(series, value) {
    if (!Number.isFinite(value) || value <= 0) return -1;
    let bestIdx = 0;
    let bestDist = Math.abs(Math.log(value) - Math.log(series[0]));
    for (let i = 1; i < series.length; i++) {
      const dist = Math.abs(Math.log(value) - Math.log(series[i]));
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function stepRoughValue(param, currentVal, delta) {
    const series = param === "rz" ? RZ_SERIES : RA_SERIES;
    if (!Number.isFinite(currentVal) || currentVal <= 0) {
      return param === "rz" ? 6.3 : 1.6;
    }
    const idx = nearestIndex(series, currentVal);
    const exactMatch = Math.abs(series[idx] - currentVal) < 1e-6;
    let nextIdx = idx;
    if (exactMatch) {
      nextIdx = idx + delta;
    } else if (delta > 0) {
      nextIdx = series[idx] > currentVal ? idx : idx + 1;
    } else if (delta < 0) {
      nextIdx = series[idx] < currentVal ? idx : idx - 1;
    }
    nextIdx = Math.max(0, Math.min(series.length - 1, nextIdx));
    return series[nextIdx];
  }

  function computePair(param, value) {
    if (!Number.isFinite(value) || value <= 0) return null;
    const isRz = param === "rz";
    const series = isRz ? RZ_SERIES : RA_SERIES;
    const otherSeries = isRz ? RA_SERIES : RZ_SERIES;
    const stdIdx = nearestIndex(series, value);
    const isStandard = Math.abs(series[stdIdx] - value) < 1e-6;

    if (!isRz) {
      const ra = value;
      const rzApprox = ra * 4;
      const rzLow = ra * 3.2;
      const rzHigh = ra * 5;
      const rzStd = otherSeries[nearestIndex(otherSeries, rzApprox)];
      const preferred = ra <= RA_PREF_MAX ? "ra" : "rz";
      return {
        param: "ra",
        isStandard,
        stdValue: series[stdIdx],
        ra,
        raStd: ra,
        raLow: ra,
        raHigh: ra,
        rz: rzApprox,
        rzStd,
        rzLow,
        rzHigh,
        preferred
      };
    }

    const rz = value;
    const raApprox = rz / 4;
    const raLow = rz / 5;
    const raHigh = rz / 3.2;
    const raStd = otherSeries[nearestIndex(otherSeries, raApprox)];
    const preferred = raApprox <= RA_PREF_MAX ? "ra" : "rz";
    return {
      param: "rz",
      isStandard,
      stdValue: series[stdIdx],
      ra: raApprox,
      raStd,
      raLow,
      raHigh,
      rz,
      rzStd: rz,
      rzLow: rz,
      rzHigh: rz,
      preferred
    };
  }

  function roundHalfUp(val, decimals) {
    const f = Math.pow(10, decimals);
    return Math.round((val + 1e-9) * f) / f;
  }

  function fmtRoughUm(val) {
    if (!Number.isFinite(val)) return "—";
    if (val >= 100) return String(Math.round(val));
    if (val >= 10) return String(roundHalfUp(val, 1));
    if (val >= 0.1) return String(roundHalfUp(val, 2));
    if (val >= 0.01) return String(roundHalfUp(val, 3));
    return String(roundHalfUp(val, 4));
  }

  function fmtRoughMm(um) {
    if (!Number.isFinite(um)) return "—";
    const mm = um / 1000;
    if (mm >= 0.1) return mm.toFixed(3);
    if (mm >= 0.001) return mm.toFixed(4);
    if (mm >= 0.0001) return mm.toFixed(5);
    return mm.toFixed(6);
  }

  /**
   * Генерирует нерегулярный профиль неровностей (8 вершин и 8 впадин разной высоты),
   * из которых автоматически выбираются 5 наибольших вершин и 5 наибольших впадин —
   * наглядно показывая принцип расчёта Rz по 10 точкам (ГОСТ 2789-73).
   */
  const PEAKS_NORM = [
    { x: 0.055, y: 0.56 },
    { x: 0.165, y: 1.12 }, // top 5
    { x: 0.285, y: 0.94 }, // top 5
    { x: 0.405, y: 0.46 },
    { x: 0.515, y: 1.04 }, // top 5
    { x: 0.640, y: 0.66 },
    { x: 0.765, y: 0.98 }, // top 5
    { x: 0.895, y: 0.92 }  // top 5
  ];
  const VALLEYS_NORM = [
    { x: 0.105, y: -0.93 }, // top 5
    { x: 0.225, y: -0.52 },
    { x: 0.345, y: -1.14 }, // top 5
    { x: 0.460, y: -0.98 }, // top 5
    { x: 0.580, y: -0.62 },
    { x: 0.700, y: -1.06 }, // top 5
    { x: 0.830, y: -0.46 },
    { x: 0.950, y: -0.89 }  // top 5
  ];

  function buildNormalizedProfile(samples = 240) {
    const knots = [{ x: 0, y: 0 }];
    for (let i = 0; i < PEAKS_NORM.length; i++) {
      knots.push(PEAKS_NORM[i], VALLEYS_NORM[i]);
    }
    knots.push({ x: 1, y: 0 });

    const points = [];
    let absSum = 0;

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      let seg = 0;
      while (seg < knots.length - 2 && t > knots[seg + 1].x) seg++;
      const a = knots[seg];
      const b = knots[seg + 1];
      const local = (b.x - a.x) > 1e-9 ? (t - a.x) / (b.x - a.x) : 0;
      const mu = (1 - Math.cos(local * Math.PI)) / 2;
      const y = a.y + (b.y - a.y) * mu;
      points.push({ x: t, y });
      absSum += Math.abs(y);
    }

    const topPeaks = [...PEAKS_NORM].sort((a, b) => b.y - a.y).slice(0, 5);
    const topValleys = [...VALLEYS_NORM].sort((a, b) => a.y - b.y).slice(0, 5);
    const avgAbs = absSum / (samples + 1);
    const avgPeak = topPeaks.reduce((s, p) => s + p.y, 0) / 5;
    const avgValley = topValleys.reduce((s, v) => s + Math.abs(v.y), 0) / 5;
    const normRz = avgPeak + avgValley; // 2.0

    return {
      points,
      peaks: PEAKS_NORM,
      valleys: VALLEYS_NORM,
      topPeaks,
      topValleys,
      avgAbs,
      normRz,
      ratio: normRz / avgAbs
    };
  }

  return {
    RA_SERIES,
    RZ_SERIES,
    parseRoughValue,
    nearestIndex,
    stepRoughValue,
    computePair,
    fmtRoughUm,
    fmtRoughMm,
    buildNormalizedProfile
  };
})();
