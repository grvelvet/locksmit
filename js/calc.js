/**
 * Расчёт предельных отклонений, интервалов, посадок и форматирование величин.
 */
window.GOST = window.GOST || {};

GOST.calc = (function () {
  const { INTERVALS, IT, SHAFT_FUND, DELTA_6, DELTA_7 } = GOST.data;
  const { DIAM_MIN, DIAM_MAX } = GOST.LIMITS;

  function isHoleField(field) {
    return field && field[0] === field[0].toUpperCase();
  }

  function parseDiameter(raw) {
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
    if (typeof raw !== "string") return NaN;
    const normalized = raw.trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(normalized)) return NaN;
    return parseFloat(normalized);
  }

  function zeroNorm(val) {
    return val === 0 ? 0 : val;
  }

  function getIntervalIndex(d) {
    if (!Number.isFinite(d) || d < DIAM_MIN || d > DIAM_MAX) return -1;
    for (let i = 0; i < INTERVALS.length; i++) {
      const itv = INTERVALS[i];
      if (itv.inclusiveMin ? (d >= itv.min && d <= itv.max) : (d > itv.min && d <= itv.max)) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Вычисляет отклонения [верхнее, нижнее] в мкм для заданного поля и индекса интервала idx (0..24).
   * Возвращает null, если поле не нормировано для данного интервала.
   */
  function getDeviations(field, idx) {
    if (idx < 0 || idx >= INTERVALS.length) return null;
    const match = field.match(/^([A-Za-z]+)(\d+)$/);
    if (!match) return null;

    const isHole = isHoleField(field);
    const letter = match[1];
    const grade = parseInt(match[2], 10);
    const tolRow = IT[grade];
    if (!tolRow) return null;
    const tol = tolRow[idx];

    if (isHole) {
      // Отверстия (заглавные буквы) -> [ES, EI]
      if (letter === "H") {
        return [tol, 0];
      }
      if (letter === "JS") {
        const half = tol / 2;
        return [half, -half];
      }
      if (["G", "F", "E", "D", "C"].includes(letter)) {
        const ei = -SHAFT_FUND[letter.toLowerCase()][idx];
        return [ei + tol, ei];
      }
      if (["K", "M", "N", "P", "R"].includes(letter)) {
        const lowKey = letter === "K" ? "k5_7" : letter.toLowerCase();
        const eiShaft = SHAFT_FUND[lowKey][idx];
        // По ГОСТ 25347-82 / ISO 286 поправка Δ применяется для размеров св. 3 мм (idx > 0).
        // Для диапазона 1..3 мм (idx === 0) Δ = 0 (K6: 0/-6, M6: -2/-8, N6: -4/-10 и т.д.).
        let delta = 0;
        if (idx > 0) {
          if (grade === 6) delta = DELTA_6[idx];
          else if (grade === 7) delta = DELTA_7[idx];
        }
        const es = -eiShaft + delta || 0;
        return [es, (es - tol) || 0];
      }
    } else {
      // Валы (строчные буквы) -> [es, ei]
      if (letter === "h") {
        return [0, -tol];
      }
      if (letter === "js") {
        const half = tol / 2;
        return [half, -half];
      }
      if (["a", "b", "c", "d", "e", "f", "g"].includes(letter)) {
        const es = SHAFT_FUND[letter][idx];
        return [es, es - tol];
      }
      if (["k", "m", "n", "p", "r", "s", "t", "u", "x", "z"].includes(letter)) {
        const key = letter === "k" ? "k5_7" : letter;
        const ei = SHAFT_FUND[key][idx];
        if (ei === null) return null; // например t6 для диаметров <= 24 мм не применяется
        return [ei + tol, ei];
      }
    }

    return null;
  }

  /**
   * Анализирует посадку отверстие/вал.
   */
  function calculateFit(hDevs, sDevs) {
    const [hEs, hEi] = hDevs;
    const [sEs, sEi] = sDevs;
    const sMax = zeroNorm(hEs - sEi);
    const sMin = zeroNorm(hEi - sEs);
    const fitTol = zeroNorm((hEs - hEi) + (sEs - sEi));
    const meanClearance = zeroNorm((sMax + sMin) / 2);

    if (sMin >= 0) {
      return { kind: "clearance", sMin, sMax, meanClearance, fitTol };
    }
    if (sMax <= 0) {
      const nMin = zeroNorm(-sMax);
      const nMax = zeroNorm(-sMin);
      return {
        kind: "interference",
        nMin,
        nMax,
        nMean: zeroNorm((nMin + nMax) / 2),
        sMin,
        sMax,
        meanClearance,
        fitTol
      };
    }
    return {
      kind: "transition",
      sMax,
      nMax: zeroNorm(-sMin),
      sMin,
      meanClearance,
      fitTol
    };
  }

  function fmtUm(val) {
    if (val === null || val === undefined || isNaN(val)) return "—";
    const sign = val > 0 ? "+" : (val < 0 ? "−" : "");
    const abs = Math.abs(val);
    return sign + (Number.isInteger(abs) ? abs : abs.toFixed(1));
  }

  function fmtAbsUm(val) {
    if (val === null || val === undefined || isNaN(val)) return "—";
    const abs = Math.abs(val);
    return Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
  }

  function fmtDevMm(um) {
    if (um === null || um === undefined || isNaN(um)) return "—";
    const mm = um / 1000;
    const sign = mm > 0 ? "+" : (mm < 0 ? "−" : "");
    const abs = Math.abs(mm);
    const str = (Math.round(abs * 10000) % 10 !== 0) ? abs.toFixed(4) : abs.toFixed(3);
    return sign + str;
  }

  function fmtSizeMm(nom, um) {
    const val = nom + um / 1000;
    const totalTenthsUm = Math.round((nom * 1000 + um) * 10);
    const hasFourthDigit = (totalTenthsUm % 10) !== 0;
    return val.toFixed(hasFourthDigit ? 4 : 3);
  }

  return {
    isHoleField,
    parseDiameter,
    getIntervalIndex,
    getDeviations,
    calculateFit,
    fmtUm,
    fmtAbsUm,
    fmtDevMm,
    fmtSizeMm
  };
})();
