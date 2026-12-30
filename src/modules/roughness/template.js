/** Module HTML templates (mounted once at init). */
export const roughnessMainHTML = `
<!-- MAIN VIEW: ROUGHNESS MODULE (ГОСТ 2789-73) -->
  <section id="band-roughness" data-module-panel="roughness" aria-label="Шероховатость поверхности ГОСТ 2789-73">
    <div class="card command-bar rough-cmd">
      <div class="segmented rough-seg" id="rough-param-toggle" role="group" aria-label="Параметр шероховатости">
        <button type="button" class="active" data-rparam="ra">Ra</button>
        <button type="button" data-rparam="rz">Rz</button>
      </div>

      <div class="rough-input-combo">
        <div class="diam-stepper rough-stepper">
          <button type="button" class="step-btn" id="btn-rough-dec" title="Предыдущее значение ряда ГОСТ" aria-label="Уменьшить шероховатость">−</button>
          <div class="diam-input-wrap">
            <label for="input-rough" id="rough-input-label">Ra</label>
            <input type="text" id="input-rough" value="1.6" inputmode="decimal" autocomplete="off" aria-label="Значение шероховатости в мкм">
            <span class="diam-unit">мкм</span>
          </div>
          <button type="button" class="step-btn" id="btn-rough-inc" title="Следующее значение ряда ГОСТ" aria-label="Увеличить шероховатость">+</button>
        </div>

        <div class="select-wrap rough-picker-wrap">
          <button type="button" id="btn-rough-picker" class="picker-btn rough-picker-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Выбрать из ряда ГОСТ 2789-73">
            <span class="rough-picker-text">Ряд <span class="mono param-case" id="rough-picker-label">Ra</span></span>
            <svg class="picker-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>
      </div>

      <div class="interval-badge">
        <span>ГОСТ&nbsp;2789&#8209;73</span>
      </div>

      <span class="fit-pill fit-clearance" id="rough-pref-badge">ПРЕДПОЧТ.&nbsp;<span class="param-case">Ra</span></span>
    </div>

    <div class="grid-2 rough-cards" id="rough-cards">
      <div class="card zone-card hole rough-card" data-rfocus="ra" role="button" tabindex="0" aria-pressed="false" title="Подсветить Ra на профиле">
        <div class="zone-header">
          <div class="zone-title"><span class="param-case">Ra</span> · среднее</div>
        </div>
        <div class="rough-card-main">
          <div class="rough-val mono" id="rough-ra-val">1.6 <span class="unit">мкм</span></div>
          <div class="rough-mm mono" id="rough-ra-mm">0.0016 мм</div>
          <div class="rough-note" id="rough-ra-note">ряд ГОСТ&nbsp;2789&#8209;73</div>
        </div>
      </div>

      <div class="card zone-card shaft rough-card" data-rfocus="rz" role="button" tabindex="0" aria-pressed="false" title="Подсветить Rz на профиле">
        <div class="zone-header">
          <div class="zone-title"><span class="param-case">Rz</span> · 10 точек</div>
        </div>
        <div class="rough-card-main">
          <div class="rough-val mono" id="rough-rz-val">≈ 6.4 <span class="unit">мкм</span></div>
          <div class="rough-mm mono" id="rough-rz-mm">≈ 0.0064 мм</div>
          <div class="rough-note" id="rough-rz-note">диап. 5.12–8 мкм (ряд: 6.3)</div>
        </div>
      </div>
    </div>

    <div class="card rough-diagram-card">
      <div class="card-title rough-diagram-title">
        <span>Профиль и диаграмма<span class="rough-title-ext"> шероховатости</span></span>
        <span class="fit-pill fit-clearance rough-title-pill" id="rough-pref-mobile">ПРЕДПОЧТ.&nbsp;<span class="param-case">Ra</span></span>
      </div>
      <div class="rough-svg-stack">
        <div class="rough-svg-box" id="rough-svg-box" role="button" tabindex="0" aria-label="Открыть схему шероховатости на весь экран">
          <svg id="rough-svg" viewBox="0 0 560 192" width="100%" aria-label="Схема микропрофиля Ra и Rz"></svg>
          <span class="svg-expand-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          </span>
        </div>
        <div class="rough-scale-box">
          <svg id="rough-scale-svg" viewBox="0 0 560 54" width="100%" aria-label="Логарифмическая шкала значений ГОСТ 2789-73"></svg>
        </div>
      </div>
    </div>
  </section>
`;

export const roughnessLegendHTML = `
<div class="legend-grid legend-roughness" data-module-legend="roughness">
      <article class="legend-block">
        <h3 class="legend-title">Параметры Ra и Rz</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt class="mono">Ra</dt><dd>Среднее арифметическое отклонение профиля (модулей <code>|y|</code> от <code>m</code>) на базовой длине <code class="mono">l</code></dd></div>
          <div class="legend-row"><dt class="mono">Rz</dt><dd>Высота неровностей по 10 точкам: среднее 5 наибольших вершин + 5 наибольших впадин (ГОСТ&nbsp;2789&#8209;73)</dd></div>
          <div class="legend-row"><dt class="mono">Rz (ISO)</dt><dd>В <code>ISO 4287 / 21920-2</code> современный <code class="mono">Rz</code> — макс. высота (бывш. <code class="mono">Rmax</code>), а <strong>не</strong> 10 точек ГОСТ</dd></div>
          <div class="legend-row"><dt class="mono">m</dt><dd>Средняя линия профиля (нулевая линия диаграммы)</dd></div>
          <div class="legend-row"><dt class="mono">l</dt><dd>Базовая длина, на которой выделяют неровности (в <code>ISO 4287</code> — <code class="mono">lr</code>)</dd></div>
        </dl>
      </article>

      <article class="legend-block">
        <h3 class="legend-title">Связь Ra и Rz (ГОСТ 2789-73)</h3>
        <dl class="legend-list">
          <div class="legend-row"><dt class="mono">Rz ≈ 4·Ra</dt><dd>Ориентировочное пересчётное отношение (зависит от профиля: обычно <code>3.2–5·Ra</code>)</dd></div>
          <div class="legend-row"><dt>Предп. Ra</dt><dd>Обычно назначают для диапазона <code>0.025–12.5 мкм</code></dd></div>
          <div class="legend-row"><dt>Предп. Rz</dt><dd>Обычно назначают для грубых поверхностей (<code>&gt; 12.5 мкм</code>) и очень гладких</dd></div>
          <div class="legend-row"><dt>мкм → мм</dt><dd><code>1 мкм = 0.001 мм</code> (одна тысячная миллиметра)</dd></div>
        </dl>
      </article>
    </div>
`;

export const roughnessPopoverHTML = `
<div class="field-popover" id="rough-popover" role="dialog" aria-modal="true" hidden>
  <div class="popover-head">
    <span class="popover-title" id="rough-popover-title">Ряд Ra</span>
    <button type="button" class="btn btn-sm btn-close-icon popover-close" id="btn-rough-popover-close" aria-label="Закрыть список">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
    </button>
  </div>
  <div class="popover-body" id="rough-popover-body" role="listbox"></div>
</div>
`;
