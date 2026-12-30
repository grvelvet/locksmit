/** Module HTML templates (mounted once at init). */
export const fitsMainHTML = `
<!-- MAIN VIEW: CALCULATOR -->
  <section class="calc-band is-module-active" id="band-calc" data-module-panel="fits">
    <div class="card command-bar">
      <div class="diam-stepper">
        <button type="button" class="step-btn" id="btn-diam-dec" title="Уменьшить на 1 мм" aria-label="Уменьшить диаметр на 1 мм">−</button>
        <div class="diam-input-wrap">
          <label for="input-diam">Ø</label>
          <input type="text" id="input-diam" value="40" inputmode="decimal" autocomplete="off" aria-label="Номинальный диаметр в мм">
          <span class="diam-unit">мм</span>
        </div>
        <button type="button" class="step-btn" id="btn-diam-inc" title="Увеличить на 1 мм" aria-label="Увеличить диаметр на 1 мм">+</button>
      </div>

      <div class="fit-select-pair" role="group" aria-label="Выбор полей допусков">
        <div class="select-wrap select-wrap-hole">
          <button type="button" id="btn-hole-picker" class="picker-btn picker-hole" aria-haspopup="listbox" aria-expanded="false" aria-label="Поле допуска отверстия">
            <span class="select-prefix" aria-hidden="true">Отв.</span>
            <span class="picker-value mono" id="hole-picker-val">H7</span>
            <svg class="picker-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>
        <span class="fit-slash" aria-hidden="true">/</span>
        <div class="select-wrap select-wrap-shaft">
          <button type="button" id="btn-shaft-picker" class="picker-btn picker-shaft" aria-haspopup="listbox" aria-expanded="false" aria-label="Поле допуска вала">
            <span class="select-prefix" aria-hidden="true">Вал</span>
            <span class="picker-value mono" id="shaft-picker-val">k6</span>
            <svg class="picker-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>
      </div>

      <div class="interval-badge" id="interval-badge">
        <span id="interval-text">Св. 30 до 40 мм</span>
      </div>

      <span class="fit-pill fit-transition" id="fit-banner">Переходная</span>
    </div>

    <div class="grid-2">
      <!-- HOLE CARD -->
      <div class="card zone-card hole">
        <div class="zone-header">
          <div class="zone-title-wrap">
            <div class="zone-title">Отверстие</div>
            <div class="zone-tol mono" id="hole-tol">TD = 25 мкм</div>
          </div>
          <div class="dev-mm-stack mono">
            <span id="hole-es-mm">+0.025</span>
            <span id="hole-ei-mm">0.000</span>
            <span class="dev-mm-label">мм</span>
          </div>
          <div class="dev-um-box">
            <div class="dev-um-val mono" id="hole-um-str">+25 / 0 мкм</div>
            <div class="dev-um-label">ES / EI</div>
          </div>
        </div>

        <div class="limits-grid">
          <div class="limit-item">
            <div class="limit-label">Мин.</div>
            <div class="limit-val mono" id="hole-min">40.000 <span class="unit">мм</span></div>
          </div>
          <div class="limit-item">
            <div class="limit-label">Макс.</div>
            <div class="limit-val mono" id="hole-max">40.025 <span class="unit">мм</span></div>
          </div>
        </div>

        <div class="target-row">
          <span class="target-title">Середина</span>
          <div class="target-val mono" id="hole-mid">40.0125 <span class="unit">мм</span></div>
        </div>
      </div>

      <!-- SHAFT CARD -->
      <div class="card zone-card shaft">
        <div class="zone-header">
          <div class="zone-title-wrap">
            <div class="zone-title">Вал</div>
            <div class="zone-tol mono" id="shaft-tol">Td = 16 мкм</div>
          </div>
          <div class="dev-mm-stack mono">
            <span id="shaft-es-mm">+0.018</span>
            <span id="shaft-ei-mm">+0.002</span>
            <span class="dev-mm-label">мм</span>
          </div>
          <div class="dev-um-box">
            <div class="dev-um-val mono" id="shaft-um-str">+18 / +2 мкм</div>
            <div class="dev-um-label">es / ei</div>
          </div>
        </div>

        <div class="limits-grid">
          <div class="limit-item">
            <div class="limit-label">Мин.</div>
            <div class="limit-val mono" id="shaft-min">40.002 <span class="unit">мм</span></div>
          </div>
          <div class="limit-item">
            <div class="limit-label">Макс.</div>
            <div class="limit-val mono" id="shaft-max">40.018 <span class="unit">мм</span></div>
          </div>
        </div>

        <div class="target-row">
          <span class="target-title">Середина</span>
          <div class="target-val mono" id="shaft-mid">40.010 <span class="unit">мм</span></div>
        </div>
      </div>
    </div>
  </section>

  <!-- MAIN VIEW: FIT & SVG DIAGRAM -->
  <section class="card card-fit is-module-active" id="band-fit" data-module-panel="fits">
    <div class="card-title fit-card-title">
      <span class="fit-title-left">
        <span>Посадка</span>
        <span class="fit-title-interval" id="interval-mobile">Св. 30 до 40 мм</span>
      </span>
      <span class="fit-pill fit-transition fit-title-pill" id="fit-banner-mobile">Переходная</span>
    </div>

    <div class="fit-grid">
      <div class="fit-metrics" id="fit-metrics"></div>
      <div class="svg-box" id="fit-svg-box" role="button" tabindex="0" aria-label="Открыть схему посадки на весь экран">
        <svg id="fit-svg" viewBox="0 0 460 196" width="100%" aria-label="Схема полей допусков и посадки"></svg>
        <span class="svg-expand-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
        </span>
      </div>
    </div>
  </section>
`;

export const fitsTableHTML = `
<!-- FULLSCREEN TABLE VIEW -->
  <section class="card table-card" id="band-table">
    <div class="table-controls">
      <div class="table-head">
        <h2 class="table-heading">Таблица допусков · <span class="mono">мкм</span></h2>
        <button type="button" class="btn btn-sm btn-close-icon table-close" id="btn-table-close" title="Вернуться к калькулятору (Esc)" aria-label="Закрыть таблицу">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <div class="table-control-groups">
        <div class="segmented" id="table-part-toggle" role="group" aria-label="Тип элемента">
          <button type="button" class="active" data-part="holes">Отверстия</button>
          <button type="button" data-part="shafts">Валы</button>
        </div>
        <div class="segmented" id="table-scope-toggle" role="group" aria-label="Набор полей таблицы">
          <button type="button" class="active" data-tscope="common">Ходовые</button>
          <button type="button" data-tscope="all">Все</button>
        </div>
      </div>
    </div>

    <div class="table-wrap" id="table-wrap">
      <table class="gost-table" id="gost-table"></table>
    </div>
  </section>
`;

export const fitsLegendHTML = `
<div class="legend-grid legend-fits is-module-active" data-module-legend="fits">
      <article class="legend-block">
        <h3 class="legend-title">Как читать запись</h3>
        <div class="legend-example">
          <div class="legend-token">
            <span class="tok-badge mono">Ø 40</span>
            <span class="tok-desc">номинальный диаметр, мм</span>
          </div>
          <div class="legend-token">
            <span class="tok-badge tok-hole mono">H7</span>
            <span class="tok-desc">отверстие (заглавная буква)</span>
          </div>
          <div class="legend-token">
            <span class="tok-badge mono">/</span>
            <span class="tok-desc">посадка (отверстие / вал)</span>
          </div>
          <div class="legend-token">
            <span class="tok-badge tok-shaft mono">k6</span>
            <span class="tok-desc">вал (строчная буква)</span>
          </div>
        </div>
        <p class="legend-note"><strong>Цифра</strong> — квалитет точности: чем меньше цифра, тем точнее размер и уже допуск (например, <code class="mono">6</code> точнее <code class="mono">7</code>).</p>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Отклонения и размеры</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt class="mono">ES / es</dt><dd>Верхнее отклонение (отверстие / вал)</dd></div>
          <div class="legend-row"><dt class="mono">EI / ei</dt><dd>Нижнее отклонение (отверстие / вал)</dd></div>
          <div class="legend-row"><dt class="mono">IT</dt><dd>Ширина допуска (разница верхн. и нижн.)</dd></div>
          <div class="legend-row"><dt>Мин. / Макс.</dt><dd>Наименьший и наибольший годные размеры</dd></div>
          <div class="legend-row"><dt>Середина</dt><dd>Целевой размер ровно в центре допуска</dd></div>
        </dl>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Единицы измерения</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt>мм</dt><dd>Миллиметр (обычная линейка / штанген)</dd></div>
          <div class="legend-row"><dt>мкм</dt><dd>Микрометр: <code>1 мкм = 0.001 мм</code></dd></div>
          <div class="legend-row"><dt>0.01 мм</dt><dd>«Сотка» — <code>10 мкм</code> (деление микрометра)</dd></div>
          <div class="legend-row"><dt>0.1 мм</dt><dd>«Десятка» — <code>100 мкм</code></dd></div>
        </dl>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Типы посадок</h3>
        <dl class="legend-list">
          <div class="legend-row">
            <dt><span class="fit-pill fit-clearance legend-pill">Зазор</span></dt>
            <dd>Отверстие всегда больше вала — свободное вращение или сдвиг</dd>
          </div>
          <div class="legend-row">
            <dt><span class="fit-pill fit-transition legend-pill">Переходная</span></dt>
            <dd>Возможен малый зазор или малый натяг — точное центрирование</dd>
          </div>
          <div class="legend-row">
            <dt><span class="fit-pill fit-interference legend-pill">Натяг</span></dt>
            <dd>Вал всегда больше отверстия — запрессовка, жёсткое соединение</dd>
          </div>
        </dl>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Основные отклонения (буквы)</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt class="mono">A–G / a–g</dt><dd>Посадки с зазором (дальше от H/h — больше зазор)</dd></div>
          <div class="legend-row"><dt class="mono">H / h</dt><dd>Базовые: <code class="mono">EI = 0</code> (отверстие), <code class="mono">es = 0</code> (вал)</dd></div>
          <div class="legend-row"><dt class="mono">JS / js</dt><dd>Симметрично <code class="mono">±IT/2</code> (ISO 286-2 / ГОСТ 25347-2013; в старом «-82» для IT7–11 округляют до целых)</dd></div>
          <div class="legend-row"><dt class="mono">K–N / k–n</dt><dd>Переходные посадки</dd></div>
          <div class="legend-row"><dt class="mono">P–Z / p–z</dt><dd>Переходные / с натягом (с H7 и точнее — натяг)</dd></div>
        </dl>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Значки и цвета в программе</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt class="mono">Ø</dt><dd>Диаметр (круглое гладкое соединение)</dd></div>
          <div class="legend-row"><dt><span class="swatch swatch-hole"></span> Синий</dt><dd>Отверстие и его поле допуска</dd></div>
          <div class="legend-row"><dt><span class="swatch swatch-shaft"></span> Янтарный</dt><dd>Вал и его поле допуска</dd></div>
          <div class="legend-row"><dt class="mono">--- 0</dt><dd>Нулевая линия (номинальный размер)</dd></div>
          <div class="legend-row"><dt class="mono">—</dt><dd>Сочетание не нормировано по ГОСТ</dd></div>
        </dl>
      </article>
    </div>
`;

export const fitsPopoverHTML = `
<div class="field-popover" id="field-popover" role="dialog" aria-modal="true" hidden>
  <div class="popover-head">
    <span class="popover-title" id="popover-title">Отверстие</span>
    <button type="button" class="btn btn-sm btn-close-icon popover-close" id="btn-popover-close" aria-label="Закрыть список">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  </div>
  <div class="popover-body" id="popover-body" role="listbox"></div>
</div>
`;
