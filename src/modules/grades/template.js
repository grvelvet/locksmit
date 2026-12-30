/** Module HTML templates (mounted once at init). */
export const gradesMainHTML = `
<!-- MAIN VIEW: TOLERANCE GRADES MODULE (ГОСТ 25346-89) -->
  <section id="band-grades" data-module-panel="grades" aria-label="Квалитеты точности ГОСТ 25346-89">
    <div class="card command-bar grades-cmd">
      <div class="diam-stepper grades-stepper">
        <button type="button" class="step-btn" id="btn-grades-dec" title="Уменьшить на 1 мм" aria-label="Уменьшить диаметр на 1 мм">−</button>
        <div class="diam-input-wrap">
          <label for="input-grades-diam">Ø</label>
          <input type="text" id="input-grades-diam" value="40" inputmode="decimal" autocomplete="off" aria-label="Номинальный диаметр в мм">
          <span class="diam-unit">мм</span>
        </div>
        <button type="button" class="step-btn" id="btn-grades-inc" title="Увеличить на 1 мм" aria-label="Увеличить диаметр на 1 мм">+</button>
      </div>

      <div class="select-wrap grades-picker-wrap">
        <button type="button" id="btn-grades-picker" class="picker-btn grades-picker-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Выбрать квалитет">
          <span class="picker-value mono" id="grades-picker-val">IT7</span>
          <svg class="picker-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
      </div>

      <div class="interval-badge" id="grades-interval-badge">
        <span id="grades-interval-text">Св. 30 до 50 мм</span>
      </div>

      <span class="fit-pill fit-transition" id="grades-group-pill">Ходовые</span>
    </div>

    <div class="grid-2 grades-cards">
      <div class="card zone-card hole">
        <div class="zone-header">
          <div class="zone-title" id="grade-selected-title">IT7 · величина допуска</div>
        </div>
        <div class="grades-card-main">
          <div class="grades-val mono" id="grade-val-um">25 <span class="unit">мкм</span></div>
          <div class="grades-sub mono" id="grade-val-mm">0.025 мм</div>
          <div class="grades-note mono" id="grade-val-formula">16·i (i ≈ 1.56 мкм)</div>
          <div class="grades-fields-row" id="grade-fields-row" aria-label="Типовые поля допусков"></div>
        </div>
      </div>

      <div class="card zone-card shaft">
        <div class="zone-header">
          <div class="zone-title">Типовая обработка и Ra</div>
        </div>
        <div class="grades-card-main">
          <div class="grades-proc-val" id="grade-proc-val">Развёртывание, чистовое точение</div>
          <div class="grades-sub mono" id="grade-ra-val">Ra ≈ 0.8–1.6 мкм</div>
          <div class="grades-note" id="grade-note-val">Самый частый квалитет для отверстий (H7)</div>
        </div>
      </div>
    </div>

    <div class="card grades-chart-card">
      <div class="card-title">
        <span>Сравнение квалитетов IT1–IT18</span>
        <span class="fit-pill fit-transition grades-title-pill" id="grades-group-mobile">Ходовые</span>
      </div>
      <div class="grades-svg-box" id="grades-svg-box">
        <svg id="grades-svg" viewBox="0 0 640 196" width="100%" aria-label="Логарифмическая диаграмма допусков IT1–IT18"></svg>
        <button type="button" class="svg-expand-badge grades-expand-btn" id="btn-grades-expand" title="Открыть диаграмму на весь экран" aria-label="Открыть диаграмму квалитетов на весь экран">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
        </button>
      </div>
    </div>

    <div class="card grades-table-card">
      <div class="grades-table-wrap">
        <table class="grades-table" aria-label="Таблица квалитетов IT1–IT18 для выбранного диаметра">
          <thead>
            <tr>
              <th>IT</th>
              <th class="g-col-um">мкм</th>
              <th class="g-col-mm">мм</th>
              <th class="g-col-ki">k·i</th>
              <th class="g-col-ra"><span class="param-case">Ra</span>, мкм</th>
              <th>Типовая обработка</th>
            </tr>
          </thead>
          <tbody id="grades-tbody"></tbody>
        </table>
      </div>
    </div>
  </section>
`;

export const gradesLegendHTML = `
<div class="legend-grid legend-grades" data-module-legend="grades">
      <article class="legend-block">
        <h3 class="legend-title">Что такое квалитет</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt class="mono">IT</dt><dd>Степень точности размера (ГОСТ 25346-89 / ISO 286-1). Меньше номер — уже допуск.</dd></div>
          <div class="legend-row"><dt class="mono">i</dt><dd>Единица допуска: <code>i = 0.45·∛D + 0.001·D</code> (мкм), где <code>D = √(D1·D2)</code>.</dd></div>
          <div class="legend-row"><dt class="mono">k·i</dt><dd>Ширина допуска для <code>IT5–IT18</code> кратна <code>i</code> (например, <code>IT7 = 16·i</code>, <code>IT6 = 10·i</code>).</dd></div>
          <div class="legend-row"><dt class="mono">IT1–IT4</dt><dd>Задаются таблично для калибров и эталонных мер длины.</dd></div>
        </dl>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Группы применения</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt><span class="fit-pill fit-clearance legend-pill">Точные</span></dt><dd><code>IT1–IT6</code> — калибры, шпиндели, подшипники, ответственные посадки.</dd></div>
          <div class="legend-row"><dt><span class="fit-pill fit-transition legend-pill">Ходовые</span></dt><dd><code>IT7–IT11</code> — массовые соединения (<code>H7/k6</code>, <code>H8/f7</code>, <code>H11/d11</code>).</dd></div>
          <div class="legend-row"><dt><span class="fit-pill fit-interference legend-pill">Свободные</span></dt><dd><code>IT12–IT18</code> — неответственные размеры, заготовки, литьё, неуказанные допуски (<code>IT14/2</code>).</dd></div>
          <div class="legend-row"><dt class="mono">Ra</dt><dd>Указаны типовые ориентировочные диапазоны шероховатости для метода обработки.</dd></div>
          <div class="legend-row"><dt><span class="g-pref-tag" style="margin-left:0">ПРЕДП.</span></dt><dd>Предпочтительные (основные) квалитеты по ГОСТ 25347-82: <code>IT6, 7, 8, 9, 11, 12, 14, 16</code>.</dd></div>
        </dl>
      </article>
    </div>
`;

export const gradesPopoverHTML = `
<div class="field-popover" id="grades-popover" role="dialog" aria-modal="true" hidden>
  <div class="popover-head">
    <span class="popover-title">Квалитет IT</span>
    <button type="button" class="btn btn-sm btn-close-icon popover-close" id="btn-grades-popover-close" aria-label="Закрыть список">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  </div>
  <div class="popover-body" id="grades-popover-body" role="listbox"></div>
</div>
`;
