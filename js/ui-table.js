/**
 * Полноэкранная таблица ГОСТ 25347-82 (открывается по кнопке «Таблица» в шапке).
 * Клик по ячейке сразу подставляет размер и поле в калькулятор и возвращает назад.
 */
window.GOST = window.GOST || {};

GOST.tableUI = (function () {
  const { INTERVALS, COMMON_HOLES, ALL_HOLES, COMMON_SHAFTS, ALL_SHAFTS } = GOST.data;
  const { isHoleField, getIntervalIndex, getDeviations, fmtUm } = GOST.calc;

  const TABLE_MODES = {
    "common-holes":  { fields: COMMON_HOLES,  title: "Ходовые отверстия" },
    "common-shafts": { fields: COMMON_SHAFTS, title: "Ходовые валы" },
    "all-holes":     { fields: ALL_HOLES,     title: "Все поля отверстий" },
    "all-shafts":    { fields: ALL_SHAFTS,    title: "Все поля валов" }
  };

  function parseTableMode() {
    const [scope, part] = GOST.state.tableMode.split("-");
    return { scope, part };
  }

  function syncModeButtons() {
    const { scope, part } = parseTableMode();
    document.querySelectorAll("#table-part-toggle button").forEach(b =>
      b.classList.toggle("active", b.dataset.part === part)
    );
    document.querySelectorAll("#table-scope-toggle button").forEach(b =>
      b.classList.toggle("active", b.dataset.tscope === scope)
    );
  }

  function getActiveConfig() {
    return TABLE_MODES[GOST.state.tableMode] || TABLE_MODES["common-holes"];
  }

  function scrollActiveRowIntoView() {
    if (!GOST.state.tableOpen) return;
    const idx = getIntervalIndex(GOST.state.diameter);
    if (idx === -1) return;
    const wrap = document.getElementById("table-wrap");
    const row = wrap && wrap.querySelector(`tr[data-row-idx="${idx}"]`);
    if (!wrap || !row) return;

    const thead = wrap.querySelector("thead");
    const headH = thead ? thead.offsetHeight : 0;
    const targetTop = row.offsetTop - headH - (wrap.clientHeight - headH) / 2 + row.offsetHeight / 2;
    wrap.scrollTop = Math.max(0, targetTop);
  }

  function renderReferenceTable() {
    const state = GOST.state;
    const table = document.getElementById("gost-table");
    const { fields } = getActiveConfig();
    const { part } = parseTableMode();

    syncModeButtons();

    const activeIdx = getIntervalIndex(state.diameter);
    const activeField = part === "holes" ? state.hole : state.shaft;

    let thead = `<thead><tr><th class="sticky-col">Диаметр, мм</th>`;
    for (const f of fields) {
      thead += `<th class="${f === activeField ? "active-col-head" : ""}">${f}</th>`;
    }
    thead += `</tr></thead>`;

    let tbody = `<tbody>`;
    INTERVALS.forEach((itv, idx) => {
      const isRowActive = idx === activeIdx;
      tbody += `<tr data-row-idx="${idx}" class="${isRowActive ? "active-diam-row" : ""}">`;
      tbody += `<td class="sticky-col">${itv.label}</td>`;

      for (const f of fields) {
        const devs = getDeviations(f, idx);
        const isColActive = f === activeField;
        const isSelected = isRowActive && isColActive;
        const cellClasses = [
          isColActive ? "active-col-cell" : "",
          isSelected ? "selected-cell" : ""
        ].filter(Boolean).join(" ");

        if (!devs) {
          tbody += `<td class="${cellClasses} cell-na">—</td>`;
        } else {
          const [up, low] = devs;
          const clsUp = up > 0 ? "cell-pos" : (up < 0 ? "cell-neg" : "cell-zero");
          const clsLow = low > 0 ? "cell-pos" : (low < 0 ? "cell-neg" : "cell-zero");
          tbody += `<td class="${cellClasses} cell-pick" data-idx="${idx}" data-field="${f}" title="Выбрать ${f} (${itv.label} мм)">
            <div class="cell-stack">
              <span class="${clsUp}">${fmtUm(up)}</span>
              <span class="${clsLow}">${fmtUm(low)}</span>
            </div>
          </td>`;
        }
      }
      tbody += `</tr>`;
    });
    tbody += `</tbody>`;

    table.innerHTML = thead + tbody;
  }

  function setTableOpen(open) {
    if (open && GOST.calcUI && GOST.calcUI.closePicker) {
      GOST.calcUI.closePicker();
    }
    if (open && GOST.state.legendOpen && GOST.app && GOST.app.setLegendOpen) {
      GOST.app.setLegendOpen(false);
    }
    GOST.state.tableOpen = Boolean(open);
    document.body.classList.toggle("view-table", GOST.state.tableOpen);
    const toggleBtn = document.getElementById("btn-table-toggle");
    if (toggleBtn) {
      toggleBtn.classList.toggle("btn-active", GOST.state.tableOpen);
      toggleBtn.setAttribute("aria-pressed", String(GOST.state.tableOpen));
    }
    if (GOST.state.tableOpen) {
      renderReferenceTable();
      requestAnimationFrame(scrollActiveRowIntoView);
    }
  }

  function bindEvents(onPickCell, onModeChange) {
    document.getElementById("btn-table-toggle").addEventListener("click", () => {
      setTableOpen(!GOST.state.tableOpen);
    });

    document.getElementById("btn-table-close").addEventListener("click", () => {
      setTableOpen(false);
    });

    document.getElementById("table-part-toggle").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !btn.dataset.part) return;
      const { scope } = parseTableMode();
      GOST.state.tableMode = `${scope}-${btn.dataset.part}`;
      onModeChange();
      renderReferenceTable();
      scrollActiveRowIntoView();
    });

    document.getElementById("table-scope-toggle").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !btn.dataset.tscope) return;
      const { part } = parseTableMode();
      GOST.state.tableMode = `${btn.dataset.tscope}-${part}`;
      onModeChange();
      renderReferenceTable();
    });

    document.getElementById("gost-table").addEventListener("click", (e) => {
      const td = e.target.closest("td[data-field]");
      if (!td) return;
      const field = td.dataset.field;
      const idx = parseInt(td.dataset.idx, 10);

      if (isHoleField(field)) GOST.state.hole = field;
      else GOST.state.shaft = field;

      if (getIntervalIndex(GOST.state.diameter) !== idx) {
        GOST.state.diameter = INTERVALS[idx].sample;
        document.getElementById("input-diam").value = GOST.state.diameter;
      }

      setTableOpen(false);
      onPickCell();
    });
  }

  return {
    renderReferenceTable,
    setTableOpen,
    bindEvents
  };
})();
