/**
 * Данные и расчёты квалитетов (стандартных допусков IT1–IT18) по ГОСТ 25346-89 / ISO 286-1.
 * IT5–IT12 переиспользуются из GOST.data.IT; IT1–IT4 и IT13–IT18 заданы по 13 основным интервалам.
 */
window.GOST = window.GOST || {};

GOST.grades = (function () {
  const { INTERVALS, IT } = GOST.data;
  const { DIAM_MIN, DIAM_MAX } = GOST.LIMITS;

  // 13 основных интервалов ГОСТ 25346-89 (мм)
  const MAIN_INTERVALS = [
    { label: "От 1 до 3",      min: 1,   max: 3,   inclusiveMin: true },
    { label: "Св. 3 до 6",     min: 3,   max: 6,   inclusiveMin: false },
    { label: "Св. 6 до 10",    min: 6,   max: 10,  inclusiveMin: false },
    { label: "Св. 10 до 18",   min: 10,  max: 18,  inclusiveMin: false },
    { label: "Св. 18 до 30",   min: 18,  max: 30,  inclusiveMin: false },
    { label: "Св. 30 до 50",   min: 30,  max: 50,  inclusiveMin: false },
    { label: "Св. 50 до 80",   min: 50,  max: 80,  inclusiveMin: false },
    { label: "Св. 80 до 120",  min: 80,  max: 120, inclusiveMin: false },
    { label: "Св. 120 до 180", min: 120, max: 180, inclusiveMin: false },
    { label: "Св. 180 до 250", min: 180, max: 250, inclusiveMin: false },
    { label: "Св. 250 до 315", min: 250, max: 315, inclusiveMin: false },
    { label: "Св. 315 до 400", min: 315, max: 400, inclusiveMin: false },
    { label: "Св. 400 до 500", min: 400, max: 500, inclusiveMin: false }
  ];

  // Точные значения IT1–IT4 и IT13–IT18 по 13 основным интервалам (мкм)
  const EXTRA_IT = {
    1:  [0.8, 1, 1, 1.2, 1.5, 1.5, 2, 2.5, 3.5, 4.5, 6, 7, 8],
    2:  [1.2, 1.5, 1.5, 2, 2.5, 2.5, 3, 4, 5, 7, 8, 9, 10],
    3:  [2, 2.5, 2.5, 3, 4, 4, 5, 6, 8, 10, 12, 13, 15],
    4:  [3, 4, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20],
    13: [140, 180, 220, 270, 330, 390, 460, 540, 630, 720, 810, 890, 970],
    14: [250, 300, 360, 430, 520, 620, 740, 870, 1000, 1150, 1300, 1400, 1550],
    15: [400, 480, 580, 700, 840, 1000, 1200, 1400, 1600, 1850, 2100, 2300, 2500],
    16: [600, 750, 900, 1100, 1300, 1600, 1900, 2200, 2500, 2900, 3200, 3600, 4000],
    17: [1000, 1200, 1500, 1800, 2100, 2500, 3000, 3500, 4000, 4600, 5200, 5700, 6300],
    18: [1400, 1800, 2200, 2700, 3300, 3900, 4600, 5400, 6300, 7200, 8100, 8900, 9700]
  };

  // Множители единицы допуска i для IT5–IT18 (ГОСТ 25346-89)
  const IT_FACTORS = {
    5: 7, 6: 10, 7: 16, 8: 25, 9: 40, 10: 64, 11: 100,
    12: 160, 13: 250, 14: 400, 15: 640, 16: 1000, 17: 1600, 18: 2500
  };

  const ALL_GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  const PREFERRED_GRADES = [6, 7, 8, 9, 11, 12, 14, 16];
  const PREFERRED_SET = new Set(PREFERRED_GRADES);

  function isPreferred(grade) {
    return PREFERRED_SET.has(grade);
  }

  const GRADE_META = {
    1:  { group: "gauge",  groupLabel: "Калибры",    ra: "0.025–0.05", process: "Концевые меры, суперфиниш",        note: "Эталонные меры длины и сверхточные калибры" },
    2:  { group: "gauge",  groupLabel: "Калибры",    ra: "0.05–0.1",   process: "Притирка, доводка",                 note: "Калибры высокой точности" },
    3:  { group: "gauge",  groupLabel: "Калибры",    ra: "0.05–0.1",   process: "Притирка, точная доводка",          note: "Калибры и прецизионные узлы" },
    4:  { group: "gauge",  groupLabel: "Калибры",    ra: "0.1–0.2",    process: "Доводка, прецизионное шлифование",  note: "Калибры и шейки шпинделей" },
    5:  { group: "fine",   groupLabel: "Точные",     ra: "0.2–0.4",    process: "Тонкое шлифование, хонингование",   note: "Особо ответственные посадки (подшипники)" },
    6:  { group: "fine",   groupLabel: "Точные",     ra: "0.4–0.8",    process: "Шлифование, чистовое развёртывание", note: "Ответственные посадки (H7/k6, H7/g6)" },
    7:  { group: "work",   groupLabel: "Ходовые",    ra: "0.8–1.6",    process: "Развёртывание, чистовое точение",   note: "Самый частый квалитет для отверстий (H7)" },
    8:  { group: "work",   groupLabel: "Ходовые",    ra: "1.6–3.2",    process: "Чистовое точение, фрезерование",    note: "Обычные точные детали, посадки H8/f7" },
    9:  { group: "work",   groupLabel: "Ходовые",    ra: "3.2–6.3",    process: "Получистовое точение, зенкерование", note: "Шпонки, шлицы, менее ответственные посадки" },
    10: { group: "work",   groupLabel: "Ходовые",    ra: "3.2–6.3",    process: "Точение, фрезерование, строгание",  note: "Черновые посадки, проходные элементы" },
    11: { group: "work",   groupLabel: "Ходовые",    ra: "6.3–12.5",   process: "Сверление, черновое точение",       note: "Свободные посадки (H11/d11), заготовки" },
    12: { group: "rough",  groupLabel: "Свободные",  ra: "6.3–25",     process: "Сверление, фрезерование, резка",    note: "Неответственные размеры без посадки" },
    13: { group: "rough",  groupLabel: "Свободные",  ra: "12.5–25",    process: "Штамповка, протяжка, обдирка",      note: "Ковка, прессование, точное литьё" },
    14: { group: "rough",  groupLabel: "Свободные",  ra: "12.5–50",    process: "Обдирка, свободная ковка, литьё",   note: "Типовой квалитет неуказанных допусков (IT14/2)" },
    15: { group: "rough",  groupLabel: "Свободные",  ra: "25–100",     process: "Литьё в кокиль, штамповка",         note: "Грубые технологические размеры" },
    16: { group: "rough",  groupLabel: "Свободные",  ra: "50–100",     process: "Литьё в землю, резка проката",      note: "Необрабатываемые поверхности" },
    17: { group: "rough",  groupLabel: "Свободные",  ra: "50–100",     process: "Прокат, грубое литьё, сварка",      note: "Крупногабаритные необработанные узлы" },
    18: { group: "rough",  groupLabel: "Свободные",  ra: "100+",       process: "Грубое литьё и штамповка",          note: "Предельно грубые размеры" }
  };

  function getMainIntervalIndex(d) {
    if (!Number.isFinite(d) || d < DIAM_MIN || d > DIAM_MAX) return -1;
    for (let i = 0; i < MAIN_INTERVALS.length; i++) {
      const itv = MAIN_INTERVALS[i];
      if (itv.inclusiveMin ? (d >= itv.min && d <= itv.max) : (d > itv.min && d <= itv.max)) {
        return i;
      }
    }
    return -1;
  }

  function getSubIntervalIndex(d) {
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
   * Возвращает ширину допуска IT в мкм для заданного квалитета (1..18) и диаметра d (1..500 мм).
   */
  function getToleranceUm(grade, d) {
    const mainIdx = getMainIntervalIndex(d);
    if (mainIdx === -1) return null;
    if (IT[grade]) {
      const subIdx = getSubIntervalIndex(d);
      return subIdx >= 0 ? IT[grade][subIdx] : null;
    }
    const row = EXTRA_IT[grade];
    return row ? row[mainIdx] : null;
  }

  /**
   * Вычисляет стандартную единицу допуска i = 0.45 * ∛D + 0.001 * D (мкм),
   * где D = √(D1·D2) — среднее геометрическое границ основного интервала.
   */
  function getToleranceUnit(mainIdx) {
    if (mainIdx < 0 || mainIdx >= MAIN_INTERVALS.length) return null;
    const itv = MAIN_INTERVALS[mainIdx];
    const D = Math.sqrt(itv.min * itv.max);
    return 0.45 * Math.cbrt(D) + 0.001 * D;
  }

  function getGradeRow(d) {
    const mainIdx = getMainIntervalIndex(d);
    if (mainIdx === -1) return null;
    const iVal = getToleranceUnit(mainIdx);
    return {
      interval: MAIN_INTERVALS[mainIdx],
      mainIdx,
      unitUm: iVal,
      items: ALL_GRADES.map((grade) => {
        const um = getToleranceUm(grade, d);
        const factor = IT_FACTORS[grade] || null;
        return {
          grade,
          um,
          mm: um / 1000,
          factor,
          preferred: isPreferred(grade),
          meta: GRADE_META[grade]
        };
      })
    };
  }

  function fmtGradeUm(val) {
    if (!Number.isFinite(val)) return "—";
    return Number.isInteger(val) ? String(val) : val.toFixed(1);
  }

  function fmtGradeMm(val) {
    if (!Number.isFinite(val)) return "—";
    const mm = val / 1000;
    if (mm >= 0.1) return mm.toFixed(3);
    if (mm >= 0.001) return mm.toFixed(4);
    return mm.toFixed(5);
  }

  return {
    MAIN_INTERVALS,
    ALL_GRADES,
    PREFERRED_GRADES,
    isPreferred,
    GRADE_META,
    IT_FACTORS,
    getMainIntervalIndex,
    getToleranceUm,
    getToleranceUnit,
    getGradeRow,
    fmtGradeUm,
    fmtGradeMm
  };
})();
