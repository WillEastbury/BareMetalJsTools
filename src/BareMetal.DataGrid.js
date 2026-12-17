/* BareMetal.DataGrid — dual mode (non-breaking).
 * Default = matrix (filter/sort/row actions). Virtualized when fetchPage / viewportHeight / virtual:true.
 * idKey ↔ keyField aliases both ways.
 */
var BareMetal = (typeof BareMetal !== "undefined") ? BareMetal : {};
BareMetal.DataGrid = (function () {
  "use strict";

  var matrixApi = (function () {

  "use strict";

  var CSS_ID = "bm-datagrid-css";
  var CSS = [
    ".bm-dg{display:flex;flex-direction:column;gap:.65rem;min-height:10rem;",
    "font-family:var(--bs-font-sans,system-ui,sans-serif);color:var(--bs-body-color,#212529)}",
    ".bm-dg-bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}",
    ".bm-dg-filter{flex:1;min-width:12rem;font:inherit;padding:.4rem .65rem;color:inherit;",
    "border:1px solid var(--bs-border-color,#dee2e6);border-radius:.45rem;",
    "background:var(--bs-surface,var(--bs-body-bg,#fff))}",
    ".bm-dg-count{font-size:.82rem;color:var(--bs-secondary-color,#6c757d);white-space:nowrap}",
    ".bm-dg-adv-btn{position:relative;flex-shrink:0}",
    ".bm-dg-adv-btn.is-on{color:var(--bs-primary,#0d6efd);",
    "border-color:color-mix(in srgb,var(--bs-primary,#0d6efd) 40%,transparent);",
    "background:color-mix(in srgb,var(--bs-primary,#0d6efd) 12%,transparent)}",
    ".bm-dg-adv-badge{position:absolute;top:-.2rem;right:-.2rem;min-width:1.05rem;height:1.05rem;",
    "padding:0 .28rem;border-radius:999px;font-size:.65rem;font-weight:700;line-height:1.05rem;",
    "text-align:center;color:#fff;background:var(--bs-primary,#0d6efd)}",
    ".bm-dg-scroller{overflow:auto;border:1px solid var(--bs-border-color,#dee2e6);",
    "border-radius:.5rem;background:var(--bs-surface,var(--bs-body-bg,#fff))}",
    ".bm-dg-table{width:100%;border-collapse:collapse;table-layout:auto}",
    ".bm-dg-table th,.bm-dg-table td{padding:.55rem .7rem;text-align:left;",
    "border-bottom:1px solid var(--bs-border-color,#dee2e6);vertical-align:middle}",
    ".bm-dg-table th{position:sticky;top:0;z-index:1;",
    "background:var(--bs-surface-2,var(--bs-light,#f8f9fa));",
    "font-size:.72rem;letter-spacing:.04em;text-transform:uppercase;",
    "color:var(--bs-secondary-color,#6c757d);",
    "font-weight:650;cursor:pointer;user-select:none;white-space:nowrap}",
    ".bm-dg-table th[aria-sort]{color:var(--bs-body-color,#212529)}",
    ".bm-dg-table th .bm-dg-sort{opacity:.45;margin-left:.25rem;font-size:.85em}",
    ".bm-dg-table th.is-sorted .bm-dg-sort{opacity:1;color:var(--bs-primary,#0d6efd)}",
    ".bm-dg-table tbody tr{cursor:pointer}",
    ".bm-dg-table tbody tr:hover{background:var(--bs-hover-bg,rgba(13,110,253,.04))}",
    ".bm-dg-table tbody tr.is-selected{background:color-mix(in srgb,var(--bs-primary,#0d6efd) 16%,transparent)}",
    ".bm-dg-table tbody tr.is-selected td{box-shadow:inset 3px 0 0 var(--bs-primary,#0d6efd)}",
    ".bm-dg-bool-cell{text-align:center;width:3.25rem}",
    ".bm-dg-bool{width:1.05rem;height:1.05rem;margin:0;vertical-align:middle;accent-color:var(--bs-primary,#0d6efd);",
    "pointer-events:none}",
    ".bm-dg-empty{padding:1.4rem .9rem;color:var(--bs-secondary-color,#6c757d);text-align:center}",
    ".bm-dg-actions{display:flex;gap:.3rem;justify-content:flex-end;align-items:center;white-space:nowrap;flex-wrap:wrap}",
    ".bm-dg-related{appearance:none;font:inherit;font-size:.72rem;font-weight:650;line-height:1;",
    "padding:.28rem .45rem;border-radius:.35rem;cursor:pointer;",
    "border:1px solid var(--bs-border-color,#dee2e6);",
    "background:var(--bs-surface,var(--bs-body-bg,#fff));color:var(--bs-body-color,#212529)}",
    ".bm-dg-related:hover{border-color:var(--bs-primary,#0d6efd);color:var(--bs-primary,#0d6efd)}",
    ".bm-dg-icon{display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;",
    "padding:0;border:1px solid transparent;border-radius:.45rem;background:transparent;",
    "color:var(--bs-secondary-color,#6c757d);cursor:pointer;",
    "transition:background .12s,color .12s,border-color .12s}",
    ".bm-dg-icon svg{width:1.05rem;height:1.05rem;display:block;pointer-events:none}",
    ".bm-dg-icon:hover{background:var(--bs-hover-bg,rgba(13,110,253,.08));",
    "color:var(--bs-primary,#0d6efd);",
    "border-color:color-mix(in srgb,var(--bs-primary,#0d6efd) 35%,transparent)}",
    ".bm-dg-icon.is-danger:hover{background:color-mix(in srgb,var(--bs-danger,#dc3545) 12%,transparent);",
    "color:var(--bs-danger,#dc3545);",
    "border-color:color-mix(in srgb,var(--bs-danger,#dc3545) 35%,transparent)}",
    ".bm-dg-icon:focus-visible{outline:2px solid color-mix(in srgb,var(--bs-primary,#0d6efd) 45%,transparent);",
    "outline-offset:1px}",
    ".bm-dg-modal-root{position:fixed;inset:0;z-index:12000;display:flex;align-items:center;",
    "justify-content:center;padding:1rem;background:rgba(15,23,42,.45)}",
    ".bm-dg-modal{width:min(34rem,100%);max-height:min(88vh,40rem);overflow:auto;",
    "background:var(--bs-surface,var(--bs-body-bg,#fff));color:var(--bs-body-color,#212529);",
    "border:1px solid var(--bs-border-color,#dee2e6);border-radius:.7rem;",
    "box-shadow:var(--bs-shadow,0 12px 40px rgba(0,0,0,.28));padding:1rem 1.05rem 1.05rem}",
    ".bm-dg-modal h3{margin:0 0 .35rem;font-size:1.05rem;letter-spacing:-.02em}",
    ".bm-dg-modal-help{margin:0 0 .85rem;font-size:.84rem;color:var(--bs-secondary-color,#6c757d);line-height:1.4}",
    ".bm-dg-modal-logic{display:flex;flex-wrap:wrap;gap:.55rem;align-items:center;margin:0 0 .75rem}",
    ".bm-dg-modal-logic label{display:inline-flex;gap:.35rem;align-items:center;font-size:.9rem;cursor:pointer}",
    ".bm-dg-rules{display:flex;flex-direction:column;gap:.55rem;margin:0 0 .85rem}",
    ".bm-dg-rule{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.95fr) minmax(0,1.2fr) auto;",
    "gap:.4rem;align-items:center}",
    ".bm-dg-rule select,.bm-dg-rule input{width:100%;min-width:0;font:inherit;padding:.38rem .5rem;",
    "color:inherit;border:1px solid var(--bs-border-color,#dee2e6);border-radius:.4rem;",
    "background:var(--bs-body-bg,var(--bs-surface,#fff))}",
    ".bm-dg-rule .bm-dg-rule-val[disabled]{opacity:.45}",
    ".bm-dg-modal-actions{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin-top:.25rem}",
    ".bm-dg-modal-actions .grow{flex:1}",
    ".bm-dg-mbtn{appearance:none;border:1px solid var(--bs-border-color,#dee2e6);border-radius:.45rem;",
    "background:var(--bs-body-bg,var(--bs-surface,#fff));color:inherit;font:inherit;",
    "padding:.42rem .75rem;cursor:pointer}",
    ".bm-dg-mbtn:hover{border-color:var(--bs-primary,#0d6efd);color:var(--bs-primary,#0d6efd)}",
    ".bm-dg-mbtn.is-primary{background:var(--bs-primary,#0d6efd);border-color:transparent;color:#fff}",
    ".bm-dg-mbtn.is-primary:hover{filter:brightness(1.08);color:#fff}",
    "@media (max-width:640px){.bm-dg-rule{grid-template-columns:1fr;}}"
  ].join("");

  var OPS = [
    { id: "contains", label: "contains", needsValue: true },
    { id: "notcontains", label: "does not contain", needsValue: true },
    { id: "eq", label: "equals", needsValue: true },
    { id: "neq", label: "does not equal", needsValue: true },
    { id: "startswith", label: "starts with", needsValue: true },
    { id: "endswith", label: "ends with", needsValue: true },
    { id: "gt", label: "greater than", needsValue: true },
    { id: "gte", label: "greater or equal", needsValue: true },
    { id: "lt", label: "less than", needsValue: true },
    { id: "lte", label: "less or equal", needsValue: true },
    { id: "empty", label: "is empty", needsValue: false },
    { id: "notempty", label: "is not empty", needsValue: false }
  ];

  function ensureCss() {
    if (typeof document === "undefined" || document.getElementById(CSS_ID)) return;
    var style = document.createElement("style");
    style.id = CSS_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function el(tag, cls) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  }

  function txt(v) {
    return v == null ? "" : String(v);
  }

  function svgIcon(paths) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    (paths || []).forEach(function (d) {
      var p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  var ICONS = {
    open: ["M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", "M15 3h6v6", "M10 14L21 3"],
    edit: ["M12 20h9", "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"],
    trash: ["M3 6h18", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6", "M10 11v6", "M14 11v6"],
    filter: [
      "M22 3H2l8 9.46V19l4 2v-8.54L22 3z"
    ],
    /* Settings / columns cog */
    cog: [
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
      "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
    ],
    /* Saved view / presets bookmark */
    bookmark: ["M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"]
  };

  function iconButton(kind, label, danger) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bm-dg-icon" + (danger ? " is-danger" : "");
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.appendChild(svgIcon(ICONS[kind] || ICONS.open));
    return btn;
  }

  function normColumns(cols) {
    return (cols || []).map(function (c) {
      if (typeof c === "string") return { key: c, label: c, sortable: true };
      var out = {
        key: c.key,
        label: c.label != null ? c.label : c.key,
        sortable: c.sortable !== false,
        width: c.width
      };
      /* Keep type so BOOL columns render as checkboxes (not "true"/"false"). */
      if (c.type) out.type = c.type;
      if (typeof c.render === "function") out.render = c.render;
      return out;
    }).filter(function (c) { return c.key; });
  }

  function cloneRules(rules) {
    return (rules || []).map(function (r) {
      return {
        column: r.column || "",
        op: r.op || "contains",
        value: r.value != null ? String(r.value) : ""
      };
    });
  }

  function opMeta(id) {
    for (var i = 0; i < OPS.length; i++) if (OPS[i].id === id) return OPS[i];
    return OPS[0];
  }

  function looksNumber(s) {
    if (s === "" || s == null) return false;
    return /^-?\d+(\.\d+)?$/.test(String(s).trim());
  }

  function compareValues(a, b) {
    var as = txt(a).trim();
    var bs = txt(b).trim();
    if (looksNumber(as) && looksNumber(bs)) {
      var an = parseFloat(as);
      var bn = parseFloat(bs);
      if (an < bn) return -1;
      if (an > bn) return 1;
      return 0;
    }
    var al = as.toLowerCase();
    var bl = bs.toLowerCase();
    if (al < bl) return -1;
    if (al > bl) return 1;
    return 0;
  }

  function matchRule(cell, rule) {
    var v = txt(cell);
    var vl = v.toLowerCase();
    var q = txt(rule.value);
    var ql = q.toLowerCase();
    switch (rule.op) {
      case "contains": return vl.indexOf(ql) >= 0;
      case "notcontains": return vl.indexOf(ql) < 0;
      case "eq": return vl === ql;
      case "neq": return vl !== ql;
      case "startswith": return vl.indexOf(ql) === 0;
      case "endswith":
        return ql === "" ? true : vl.lastIndexOf(ql) === vl.length - ql.length;
      case "empty": return v.trim() === "";
      case "notempty": return v.trim() !== "";
      case "gt": return compareValues(v, q) > 0;
      case "gte": return compareValues(v, q) >= 0;
      case "lt": return compareValues(v, q) < 0;
      case "lte": return compareValues(v, q) <= 0;
      default: return true;
    }
  }

  function create(target, options) {
    ensureCss();
    options = options || {};
    var root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) throw new Error("DataGrid target not found.");

    var idKey = options.idKey || "Id";
    var columns = normColumns(options.columns);
    var records = (options.rows || options.records || []).slice();
    var resolve = typeof options.resolve === "function"
      ? options.resolve
      : function (_key, value) { return value; };
    var emptyText = options.emptyText || "No rows.";
    var state = {
      filter: String(options.filter || ""),
      sortKey: options.sortKey || "",
      sortDir: options.sortDir === "desc" ? "desc" : "asc",
      selectedId: options.selectedId != null ? options.selectedId : null,
      advLogic: options.advLogic === "or" ? "or" : "and",
      advRules: cloneRules(options.advRules || [])
    };

    var wrap = el("div", "bm-dg");
    wrap.setAttribute("data-testid", options.testId || "datagrid");
    var bar = el("div", "bm-dg-bar");
    var filter = document.createElement("input");
    filter.type = "search";
    filter.className = "bm-dg-filter";
    filter.placeholder = options.filterPlaceholder || "Filter this page…";
    filter.value = state.filter;
    filter.setAttribute("aria-label", "Quick filter");
    var advBtn = iconButton("filter", "Advanced filter");
    advBtn.classList.add("bm-dg-adv-btn");
    advBtn.setAttribute("data-testid", "datagrid-adv-filter");
    var advBadge = el("span", "bm-dg-adv-badge");
    advBadge.hidden = true;
    advBtn.appendChild(advBadge);
    var count = el("span", "bm-dg-count");
    bar.appendChild(filter);
    bar.appendChild(advBtn);
    if (typeof options.onPresets === "function") {
      var presetsBtn = iconButton("bookmark", "Presets");
      presetsBtn.classList.add("bm-dg-presets-btn");
      presetsBtn.setAttribute("data-testid", "presets-open");
      presetsBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        options.onPresets();
      });
      bar.appendChild(presetsBtn);
    }
    if (typeof options.onColumns === "function") {
      var colsBtn = iconButton("cog", "Columns");
      colsBtn.classList.add("bm-dg-cols-btn");
      colsBtn.setAttribute("data-testid", "datagrid-columns");
      colsBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        options.onColumns();
      });
      bar.appendChild(colsBtn);
    }
    bar.appendChild(count);

    var scroller = el("div", "bm-dg-scroller");
    var table = el("table", "bm-dg-table");
    table.setAttribute("role", "grid");
    var thead = document.createElement("thead");
    var tbody = document.createElement("tbody");
    table.appendChild(thead);
    table.appendChild(tbody);
    scroller.appendChild(table);

    wrap.appendChild(bar);
    wrap.appendChild(scroller);
    root.appendChild(wrap);

    var modalRoot = null;

    function rowId(row) {
      if (!row) return null;
      if (row[idKey] != null) return row[idKey];
      if (row.id != null) return row.id;
      return null;
    }

    function display(col, row) {
      var raw = row ? row[col.key] : undefined;
      var v = resolve(col.key, raw, row);
      return txt(v);
    }

    function isBoolColumn(col) {
      return !!(col && (col.type === "boolean" || col.type === "bool"));
    }

    function boolChecked(col, row) {
      var raw = row ? row[col.key] : undefined;
      if (typeof raw === "boolean") return raw;
      if (raw === 1 || raw === "1") return true;
      if (raw === 0 || raw === "0" || raw == null || raw === "") return false;
      var v = resolve(col.key, raw, row);
      if (typeof v === "boolean") return v;
      var s = String(v == null ? "" : v).toLowerCase();
      return s === "true" || s === "1" || s === "yes";
    }

    function activeAdvCount() {
      var n = 0;
      for (var i = 0; i < state.advRules.length; i++) {
        var r = state.advRules[i];
        if (!r.column) continue;
        var meta = opMeta(r.op);
        if (!meta.needsValue) { n++; continue; }
        if (txt(r.value) !== "") n++;
      }
      return n;
    }

    function rulePasses(row, rule) {
      if (!rule.column) return true;
      var meta = opMeta(rule.op);
      if (meta.needsValue && txt(rule.value) === "") return true;
      return matchRule(display({ key: rule.column }, row), rule);
    }

    function filtered() {
      var q = state.filter.trim().toLowerCase();
      var list = records.slice();
      if (q) {
        list = list.filter(function (row) {
          for (var i = 0; i < columns.length; i++) {
            if (display(columns[i], row).toLowerCase().indexOf(q) >= 0) return true;
          }
          return false;
        });
      }
      var rules = state.advRules.filter(function (r) {
        if (!r.column) return false;
        var meta = opMeta(r.op);
        if (!meta.needsValue) return true;
        return txt(r.value) !== "";
      });
      if (rules.length) {
        list = list.filter(function (row) {
          if (state.advLogic === "or") {
            for (var i = 0; i < rules.length; i++) if (rulePasses(row, rules[i])) return true;
            return false;
          }
          for (var j = 0; j < rules.length; j++) if (!rulePasses(row, rules[j])) return false;
          return true;
        });
      }
      if (state.sortKey) {
        var key = state.sortKey;
        var dir = state.sortDir === "desc" ? -1 : 1;
        list.sort(function (a, b) {
          return compareValues(display({ key: key }, a), display({ key: key }, b)) * dir;
        });
      }
      return list;
    }

    function paintAdvButton() {
      var n = activeAdvCount();
      advBtn.classList.toggle("is-on", n > 0);
      if (n > 0) {
        advBadge.hidden = false;
        advBadge.textContent = String(n);
        advBtn.title = "Advanced filter (" + n + " active)";
      } else {
        advBadge.hidden = true;
        advBtn.title = "Advanced filter";
      }
    }

    function closeModal() {
      if (!modalRoot) return;
      if (modalRoot.parentNode) modalRoot.parentNode.removeChild(modalRoot);
      modalRoot = null;
      advBtn.focus();
    }

    function openAdvancedFilter() {
      if (modalRoot) return;
      var draftLogic = state.advLogic;
      var draft = cloneRules(state.advRules);
      if (!draft.length) {
        draft.push({
          column: columns[0] ? columns[0].key : "",
          op: "contains",
          value: ""
        });
      }

      modalRoot = el("div", "bm-dg-modal-root");
      modalRoot.setAttribute("role", "presentation");
      var dialog = el("div", "bm-dg-modal");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      dialog.setAttribute("aria-label", "Advanced filter");
      dialog.setAttribute("data-testid", "datagrid-adv-modal");

      var title = document.createElement("h3");
      title.textContent = "Advanced filter";
      var help = el("p", "bm-dg-modal-help");
      help.textContent = "Combine column rules. Quick search above still applies.";
      dialog.appendChild(title);
      dialog.appendChild(help);

      var logicRow = el("div", "bm-dg-modal-logic");
      function radio(val, label) {
        var lab = document.createElement("label");
        var inp = document.createElement("input");
        inp.type = "radio";
        inp.name = "bm-dg-logic";
        inp.value = val;
        inp.checked = draftLogic === val;
        inp.onchange = function () { draftLogic = val; };
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(label));
        return lab;
      }
      logicRow.appendChild(radio("and", "Match all rules (AND)"));
      logicRow.appendChild(radio("or", "Match any rule (OR)"));
      dialog.appendChild(logicRow);

      var rulesHost = el("div", "bm-dg-rules");
      dialog.appendChild(rulesHost);

      function paintRules() {
        rulesHost.innerHTML = "";
        draft.forEach(function (rule, idx) {
          var row = el("div", "bm-dg-rule");
          var colSel = document.createElement("select");
          colSel.setAttribute("aria-label", "Column");
          columns.forEach(function (c) {
            var o = document.createElement("option");
            o.value = c.key;
            o.textContent = c.label;
            if (c.key === rule.column) o.selected = true;
            colSel.appendChild(o);
          });
          if (!rule.column && columns[0]) rule.column = columns[0].key;
          colSel.onchange = function () { rule.column = colSel.value; };

          var opSel = document.createElement("select");
          opSel.setAttribute("aria-label", "Operator");
          OPS.forEach(function (op) {
            var o = document.createElement("option");
            o.value = op.id;
            o.textContent = op.label;
            if (op.id === rule.op) o.selected = true;
            opSel.appendChild(o);
          });

          var val = document.createElement("input");
          val.type = "text";
          val.className = "bm-dg-rule-val";
          val.placeholder = "Value";
          val.value = rule.value || "";
          val.setAttribute("aria-label", "Value");
          val.oninput = function () { rule.value = val.value; };

          function syncVal() {
            var meta = opMeta(rule.op);
            val.disabled = !meta.needsValue;
            if (!meta.needsValue) val.value = "";
          }
          opSel.onchange = function () {
            rule.op = opSel.value;
            syncVal();
          };
          syncVal();

          var rm = iconButton("trash", "Remove rule", true);
          rm.onclick = function () {
            draft.splice(idx, 1);
            if (!draft.length) {
              draft.push({
                column: columns[0] ? columns[0].key : "",
                op: "contains",
                value: ""
              });
            }
            paintRules();
          };

          row.appendChild(colSel);
          row.appendChild(opSel);
          row.appendChild(val);
          row.appendChild(rm);
          rulesHost.appendChild(row);
        });
      }
      paintRules();

      var actions = el("div", "bm-dg-modal-actions");
      var add = el("button", "bm-dg-mbtn");
      add.type = "button";
      add.textContent = "Add rule";
      add.onclick = function () {
        draft.push({
          column: columns[0] ? columns[0].key : "",
          op: "contains",
          value: ""
        });
        paintRules();
      };
      var grow = el("span", "grow");
      var clear = el("button", "bm-dg-mbtn");
      clear.type = "button";
      clear.textContent = "Clear";
      clear.onclick = function () {
        state.advLogic = "and";
        state.advRules = [];
        closeModal();
        render();
        if (typeof options.onAdvancedFilter === "function") {
          options.onAdvancedFilter({ logic: state.advLogic, rules: [] });
        }
      };
      var cancel = el("button", "bm-dg-mbtn");
      cancel.type = "button";
      cancel.textContent = "Cancel";
      cancel.onclick = closeModal;
      var apply = el("button", "bm-dg-mbtn is-primary");
      apply.type = "button";
      apply.textContent = "Apply";
      apply.onclick = function () {
        state.advLogic = draftLogic;
        state.advRules = cloneRules(draft).filter(function (r) { return r.column; });
        closeModal();
        render();
        if (typeof options.onAdvancedFilter === "function") {
          options.onAdvancedFilter({
            logic: state.advLogic,
            rules: cloneRules(state.advRules)
          });
        }
      };
      actions.appendChild(add);
      actions.appendChild(grow);
      actions.appendChild(clear);
      actions.appendChild(cancel);
      actions.appendChild(apply);
      dialog.appendChild(actions);

      modalRoot.appendChild(dialog);
      modalRoot.addEventListener("click", function (ev) {
        if (ev.target === modalRoot) closeModal();
      });
      document.body.appendChild(modalRoot);
      var first = dialog.querySelector("select,input,button");
      if (first) first.focus();
    }

    /* Builtin Open/Edit/Delete; set rowActions:false to hide (row click still opens). */
    function showBuiltinActions() {
      return options.rowActions !== false;
    }
    function hasActionsCol() {
      return showBuiltinActions() || typeof options.rowExtras === "function";
    }

    function paintHead() {
      thead.innerHTML = "";
      var tr = document.createElement("tr");
      columns.forEach(function (col) {
        var th = document.createElement("th");
        th.textContent = col.label;
        if (col.width) th.style.width = col.width;
        if (col.sortable) {
          var mark = el("span", "bm-dg-sort");
          var sorted = state.sortKey === col.key;
          mark.textContent = sorted
            ? (state.sortDir === "desc" ? "▼" : "▲")
            : "↕";
          th.appendChild(mark);
          if (sorted) {
            th.classList.add("is-sorted");
            th.setAttribute("aria-sort", state.sortDir === "desc" ? "descending" : "ascending");
          } else {
            th.removeAttribute("aria-sort");
          }
          th.title = sorted
            ? ("Sorted " + state.sortDir + " — click to " +
              (state.sortDir === "asc" ? "sort descending" : "clear sort"))
            : "Sort by " + col.label;
          th.onclick = function () {
            if (state.sortKey === col.key) {
              if (state.sortDir === "asc") state.sortDir = "desc";
              else {
                state.sortKey = "";
                state.sortDir = "asc";
              }
            } else {
              state.sortKey = col.key;
              state.sortDir = "asc";
            }
            render();
            if (typeof options.onSort === "function") {
              options.onSort(state.sortKey, state.sortDir);
            }
          };
        }
        tr.appendChild(th);
      });
      if (hasActionsCol()) {
        var act = document.createElement("th");
        act.textContent = "";
        act.style.width = "1%";
        tr.appendChild(act);
      }
      thead.appendChild(tr);
    }

    function selectRow(row, silent) {
      state.selectedId = rowId(row);
      Array.prototype.forEach.call(tbody.querySelectorAll("tr"), function (tr) {
        var id = tr.getAttribute("data-id");
        tr.classList.toggle(
          "is-selected",
          state.selectedId != null && String(state.selectedId) === String(id)
        );
      });
      if (!silent && typeof options.onSelect === "function") {
        options.onSelect(row, state.selectedId);
      }
    }

    function fireOpen(row) {
      var id = rowId(row);
      if (typeof options.onOpen === "function") options.onOpen(row, id);
      else if (typeof options.onEdit === "function") options.onEdit(id, row);
    }

    function fireEdit(row) {
      var id = rowId(row);
      if (typeof options.onEdit === "function") options.onEdit(id, row);
      else if (typeof options.onOpen === "function") options.onOpen(row, id);
    }

    function fireDelete(row) {
      var id = rowId(row);
      if (typeof options.onDelete === "function") options.onDelete(id, row);
    }

    function render() {
      paintHead();
      paintAdvButton();
      tbody.innerHTML = "";
      var list = filtered();
      var bits = [list.length + (list.length === 1 ? " row" : " rows")];
      if (state.filter) bits.push("search");
      var advN = activeAdvCount();
      if (advN) bits.push(advN + " rule" + (advN === 1 ? "" : "s"));
      if (state.sortKey) bits.push("sorted");
      count.textContent = bits.join(" · ");
      if (!list.length) {
        var empty = el("div", "bm-dg-empty");
        empty.textContent = emptyText;
        var td = document.createElement("td");
        td.colSpan = columns.length + (hasActionsCol() ? 1 : 0);
        td.appendChild(empty);
        var tr = document.createElement("tr");
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
      }
      list.forEach(function (row) {
        var tr = document.createElement("tr");
        var id = rowId(row);
        if (id != null) tr.setAttribute("data-id", String(id));
        if (state.selectedId != null && String(state.selectedId) === String(id)) {
          tr.classList.add("is-selected");
        }
        columns.forEach(function (col) {
          var td = document.createElement("td");
          if (isBoolColumn(col)) {
            td.className = "bm-dg-bool-cell";
            var cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "bm-dg-bool";
            cb.checked = boolChecked(col, row);
            cb.disabled = true;
            cb.tabIndex = -1;
            cb.setAttribute("aria-label", col.label || col.key || "flag");
            td.appendChild(cb);
          } else {
            var span = el("span", "bm-dg-cell");
            span.textContent = display(col, row);
            td.appendChild(span);
          }
          tr.appendChild(td);
        });
        if (hasActionsCol()) {
          var actions = document.createElement("td");
          var box = el("div", "bm-dg-actions");
          if (showBuiltinActions()) {
            if (!options.readOnly || typeof options.onOpen === "function") {
              var open = iconButton("open", options.openLabel || "Open");
              open.onclick = function (ev) {
                ev.stopPropagation();
                selectRow(row, true);
                fireOpen(row);
              };
              box.appendChild(open);
            }
            if (!options.readOnly) {
              var edit = iconButton("edit", options.editLabel || "Edit");
              edit.onclick = function (ev) {
                ev.stopPropagation();
                selectRow(row, true);
                fireEdit(row);
              };
              var del = iconButton("trash", options.deleteLabel || "Delete", true);
              del.onclick = function (ev) {
                ev.stopPropagation();
                selectRow(row, true);
                fireDelete(row);
              };
              box.appendChild(edit);
              box.appendChild(del);
            }
          }
          if (typeof options.rowExtras === "function") {
            try {
              options.rowExtras(row, box);
            } catch (eExtras) { /* ignore paint extras */ }
          }
          actions.appendChild(box);
          tr.appendChild(actions);
        }

        /* Row click → edit when editable; else open/view. */
        tr.onclick = function () {
          selectRow(row, true);
          if (!options.readOnly && typeof options.onEdit === "function")
            fireEdit(row);
          else if (typeof options.onOpen === "function") fireOpen(row);
        };
        tr.ondblclick = function (ev) {
          /* Click already opens; swallow the second navigation. */
          ev.preventDefault();
        };
        tbody.appendChild(tr);
      });
    }

    filter.addEventListener("input", function () {
      state.filter = filter.value;
      render();
      if (typeof options.onFilter === "function") options.onFilter(state.filter);
    });
    advBtn.addEventListener("click", openAdvancedFilter);

    document.addEventListener("keydown", function onKey(ev) {
      if (!modalRoot) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeModal();
      }
    });

    render();

    return {
      el: wrap,
      selected: function () { return state.selectedId; },
      selectedRow: function () {
        var id = state.selectedId;
        if (id == null) return null;
        for (var i = 0; i < records.length; i++) {
          if (String(rowId(records[i])) === String(id)) return records[i];
        }
        return null;
      },
      setRows: function (next) {
        records = (next || []).slice();
        render();
      },
      filter: function (q) {
        if (q == null) return state.filter;
        state.filter = String(q);
        filter.value = state.filter;
        render();
        return state.filter;
      },
      advancedFilter: function (next) {
        if (next == null) {
          return {
            logic: state.advLogic,
            rules: cloneRules(state.advRules)
          };
        }
        state.advLogic = next.logic === "or" ? "or" : "and";
        state.advRules = cloneRules(next.rules || []);
        render();
        return {
          logic: state.advLogic,
          rules: cloneRules(state.advRules)
        };
      },
      sort: function (key, dir) {
        if (key == null) return { key: state.sortKey, dir: state.sortDir };
        state.sortKey = key ? String(key) : "";
        state.sortDir = dir === "desc" ? "desc" : "asc";
        render();
        return { key: state.sortKey, dir: state.sortDir };
      },
      refresh: render,
      columns: function (next) {
        if (next == null) return columns.slice();
        columns = normColumns(next || []);
        if (
          state.sortKey &&
          !columns.some(function (c) {
            return c.key === state.sortKey;
          })
        ) {
          state.sortKey = '';
          state.sortDir = 'asc';
        }
        render();
        return columns.slice();
      }
    };
  }

  return { create: create, operators: OPS.slice() };

  })();

  var virtualApi = (function () {

  'use strict';

  var styleId = 'bm-data-grid-styles';
  var gridSequence = 0;

  function clone(value) {
    var out;
    var key;
    var index;
    if (value == null || typeof value !== 'object') return value;
    if (value instanceof Date) return new Date(value.getTime());
    if (Array.isArray(value)) {
      out = [];
      for (index = 0; index < value.length; index++) out.push(clone(value[index]));
      return out;
    }
    out = {};
    for (key in value) if (Object.prototype.hasOwnProperty.call(value, key)) out[key] = clone(value[key]);
    return out;
  }

  function getValue(target, path) {
    return String(path || '').split('.').reduce(function (value, key) {
      return value == null ? undefined : value[key];
    }, target);
  }

  function setValue(target, path, value) {
    var keys = String(path || '').split('.');
    var node = target;
    var index;
    if (!keys[0]) throw new TypeError('Bulk edit field path is required');
    for (index = 0; index < keys.length - 1; index++) {
      if (!node[keys[index]] || typeof node[keys[index]] !== 'object') node[keys[index]] = {};
      node = node[keys[index]];
    }
    node[keys[keys.length - 1]] = clone(value);
  }

  function normalizeColumn(column) {
    var key;
    var label;
    if (typeof column === 'string') {
      var separator = column.indexOf(':');
      key = separator < 0 ? column.trim() : column.slice(separator + 1).trim();
      label = separator < 0 ? key.charAt(0).toUpperCase() + key.slice(1) : column.slice(0, separator).trim();
      return { key: key, label: label, type: 'text', editable: false };
    }
    if (!column || typeof column.key !== 'string' || !column.key) throw new TypeError('Each data-grid column requires a key');
    return {
      key: column.key,
      label: column.label || column.key.charAt(0).toUpperCase() + column.key.slice(1),
      type: column.type || 'text',
      editable: column.editable === true || column.bulkEditable === true,
      render: typeof column.render === 'function' ? column.render : null,
      sort: column.sort !== false
    };
  }

  function injectStyles(doc) {
    if (doc.getElementById(styleId)) return;
    var style = doc.createElement('style');
    style.id = styleId;
    style.textContent =
      '.bm-data-grid{display:flex;flex-direction:column;gap:.5rem;min-width:0}' +
      '.bm-data-grid-scroll{overflow:auto;max-height:var(--bm-data-grid-height,24rem);border:1px solid var(--bs-border,#cbd5e1);border-radius:.5rem}' +
      '.bm-data-grid table{width:100%;border-collapse:collapse;margin:0}' +
      '.bm-data-grid thead th{position:sticky;top:0;z-index:1;background:var(--bs-surface,#fff)}' +
      '.bm-data-grid-row{height:var(--bm-data-grid-row-height,36px)}' +
      '.bm-data-grid-row td{height:var(--bm-data-grid-row-height,36px);max-height:var(--bm-data-grid-row-height,36px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.bm-data-grid-spacer td{padding:0!important;border:0!important;line-height:0;font-size:0}' +
      '.bm-data-grid-toolbar,.bm-data-grid-pager{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}' +
      '.bm-data-grid-status{min-height:1.25em}' +
      '.bm-data-grid-bulk{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}';
    (doc.head || doc.documentElement).appendChild(style);
  }

  function create(target, options) {
    var cfg = options || {};
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    var doc = host && host.ownerDocument ? host.ownerDocument : document;
    var localMode = typeof cfg.fetchPage !== 'function';
    var pageSize = Math.max(1, Math.floor(Number(cfg.pageSize) || 100));
    var rowHeight = Math.max(16, Math.floor(Number(cfg.rowHeight) || 36));
    var overscan = Math.max(0, Math.floor(Number(cfg.overscan) || 4));
    var viewportHeight = Math.max(rowHeight, Number(cfg.viewportHeight) || 360);
    var keyField = cfg.keyField || 'id';
    var columns = (cfg.columns || (Array.isArray(cfg.rows) && cfg.rows.length ? Object.keys(cfg.rows[0]) : []))
      .map(normalizeColumn);
    if (!host) throw new Error('DataGrid target not found');
    if (!columns.length) throw new TypeError('DataGrid requires columns or at least one initial row');
    var localRows = Array.isArray(cfg.rows) ? cfg.rows.map(clone) : [];
    var pageRows = [];
    var total = localRows.length;
    var page = 0;
    var sort = { key: null, direction: 'asc' };
    var filters = clone(cfg.filters || {});
    var selectedIds = new Set();
    var rowCache = new Map();
    var rowIdentity = new WeakMap();
    var fallbackRowId = 0;
    var requestId = 0;
    var controller = null;
    var loading = false;
    var destroyed = false;
    var ready = Promise.resolve();
    var instanceId = 'bm-data-grid-' + (++gridSequence);
    var api;

    injectStyles(doc);
    var root = doc.createElement('section');
    root.className = 'bm-data-grid';
    root.dataset.gridId = instanceId;
    root.style.setProperty('--bm-data-grid-row-height', rowHeight + 'px');
    root.style.setProperty('--bm-data-grid-height', viewportHeight + 'px');

    var toolbar = doc.createElement('div');
    toolbar.className = 'bm-data-grid-toolbar';
    var selectedLabel = doc.createElement('span');
    selectedLabel.className = 'sm fg-m';
    selectedLabel.setAttribute('aria-live', 'polite');
    toolbar.appendChild(selectedLabel);

    var bulkControls = doc.createElement('div');
    bulkControls.className = 'bm-data-grid-bulk';
    var editableColumns = columns.filter(function (column) { return column.editable; });
    var bulkField = doc.createElement('select');
    bulkField.className = 'fc';
    bulkField.setAttribute('aria-label', 'Bulk edit field');
    editableColumns.forEach(function (column) {
      var option = doc.createElement('option');
      option.value = column.key;
      option.textContent = column.label;
      bulkField.appendChild(option);
    });
    var bulkValue = doc.createElement('input');
    bulkValue.className = 'fc';
    bulkValue.setAttribute('aria-label', 'Bulk edit value');
    var bulkApply = doc.createElement('button');
    bulkApply.className = 'bt bt-op bt-s';
    bulkApply.type = 'button';
    bulkApply.textContent = 'Apply to selected';
    bulkApply.disabled = true;
    if (editableColumns.length) {
      bulkValue.type = editableColumns[0].type === 'number' ? 'number' : 'text';
      bulkControls.appendChild(bulkField);
      bulkControls.appendChild(bulkValue);
      bulkControls.appendChild(bulkApply);
      toolbar.appendChild(bulkControls);
      bulkField.addEventListener('change', function () {
        var column = columns.find(function (item) { return item.key === bulkField.value; });
        bulkValue.type = column && column.type === 'number' ? 'number' : 'text';
        bulkValue.value = '';
      });
    } else {
      bulkControls.hidden = true;
    }

    var status = doc.createElement('div');
    status.className = 'bm-data-grid-status sm fg-m';
    status.setAttribute('role', 'status');
    status.textContent = localMode ? localRows.length + ' records' : 'Ready to load records';

    var scroller = doc.createElement('div');
    scroller.className = 'bm-data-grid-scroll';
    scroller.tabIndex = 0;
    scroller.setAttribute('role', 'region');
    scroller.setAttribute('aria-label', cfg.label || 'Data table');
    var table = doc.createElement('table');
    table.className = 'table';
    var thead = doc.createElement('thead');
    var tbody = doc.createElement('tbody');
    table.appendChild(thead);
    table.appendChild(tbody);
    scroller.appendChild(table);

    var pager = doc.createElement('div');
    pager.className = 'bm-data-grid-pager';
    var previousButton = doc.createElement('button');
    previousButton.className = 'bt bt-os bt-s';
    previousButton.type = 'button';
    previousButton.textContent = 'Previous';
    var pageLabel = doc.createElement('span');
    pageLabel.className = 'sm fg-m';
    pageLabel.setAttribute('aria-live', 'polite');
    var nextButton = doc.createElement('button');
    nextButton.className = 'bt bt-os bt-s';
    nextButton.type = 'button';
    nextButton.textContent = 'Next';
    pager.appendChild(previousButton);
    pager.appendChild(pageLabel);
    pager.appendChild(nextButton);

    root.appendChild(toolbar);
    root.appendChild(status);
    root.appendChild(scroller);
    root.appendChild(pager);
    host.appendChild(root);

    function rowId(row, index) {
      var value = getValue(row, keyField);
      if (value != null) return String(value);
      if (!localMode) throw new Error('Server-paged rows require a stable keyField');
      if (!row || typeof row !== 'object') throw new TypeError('DataGrid rows must be objects');
      if (!rowIdentity.has(row)) rowIdentity.set(row, 'row-' + (++fallbackRowId));
      return rowIdentity.get(row);
    }

    function sortedRows(rows) {
      var output = rows.slice();
      if (!sort.key) return output;
      output.sort(function (a, b) {
        var left = getValue(a, sort.key);
        var right = getValue(b, sort.key);
        var result;
        if (left == null) left = '';
        if (right == null) right = '';
        if (typeof left === 'number' && typeof right === 'number') result = left - right;
        else result = String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: 'base' });
        return sort.direction === 'asc' ? result : -result;
      });
      return output;
    }

    function activeLocalRows() {
      var rows = sortedRows(filteredLocalRows());
      return rows.slice(page * pageSize, (page + 1) * pageSize);
    }

    function filteredLocalRows() {
      var keys = Object.keys(filters || {});
      if (!keys.length) return localRows.slice();
      return localRows.filter(function (row) {
        return keys.every(function (key) {
          var expected = filters[key];
          var actual = getValue(row, key);
          if (expected == null || expected === '') return true;
          if (typeof expected === 'function') return !!expected(actual, row);
          if (Array.isArray(expected)) return expected.indexOf(actual) >= 0;
          if (typeof expected === 'string') return String(actual == null ? '' : actual).toLowerCase().indexOf(expected.toLowerCase()) >= 0;
          return actual === expected;
        });
      });
    }

    function updateLocalTotal() {
      if (localMode) total = filteredLocalRows().length;
    }

    function notifySelection() {
      var ids = Array.from(selectedIds);
      selectedLabel.textContent = ids.length ? ids.length + ' selected' : 'No rows selected';
      bulkApply.disabled = !ids.length;
      if (typeof cfg.onSelectionChange === 'function') {
        cfg.onSelectionChange(ids, ids.map(function (id) { return rowCache.get(id); }).filter(Boolean));
      }
    }

    function visibleWindow() {
      var count = pageRows.length;
      var viewport = scroller.clientHeight || viewportHeight;
      var visible = Math.ceil(viewport / rowHeight);
      var start = Math.max(0, Math.floor(scroller.scrollTop / rowHeight) - overscan);
      var end = Math.min(count, start + visible + overscan * 2);
      return { start: start, end: end };
    }

    function spacerRow(height) {
      if (height <= 0) return null;
      var row = doc.createElement('tr');
      row.className = 'bm-data-grid-spacer';
      row.setAttribute('aria-hidden', 'true');
      var cell = doc.createElement('td');
      cell.colSpan = columns.length + 1;
      cell.style.height = height + 'px';
      row.appendChild(cell);
      return row;
    }

    function renderRows() {
      var windowRange = visibleWindow();
      var fragment = doc.createDocumentFragment();
      var index;
      var row;
      var tr;
      var selectionCell;
      var checkbox;
      var cell;
      var column;
      var value;
      var rendered;
      if (!pageRows.length) {
        var empty = doc.createElement('tr');
        var emptyCell = doc.createElement('td');
        emptyCell.colSpan = columns.length + 1;
        emptyCell.textContent = cfg.emptyText || 'No records';
        empty.appendChild(emptyCell);
        fragment.appendChild(empty);
        tbody.replaceChildren(fragment);
        return;
      }
      var topSpacer = spacerRow(windowRange.start * rowHeight);
      if (topSpacer) fragment.appendChild(topSpacer);
      for (index = windowRange.start; index < windowRange.end; index++) {
        row = pageRows[index];
        if (!row || typeof row !== 'object') throw new TypeError('DataGrid rows must be objects');
        tr = doc.createElement('tr');
        tr.className = 'bm-data-grid-row';
        tr.dataset.rowId = rowId(row, index);
        selectionCell = doc.createElement('td');
        checkbox = doc.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = selectedIds.has(tr.dataset.rowId);
        checkbox.setAttribute('aria-label', 'Select row ' + tr.dataset.rowId);
        checkbox.addEventListener('change', function (event) {
          var selectedId = event.currentTarget.closest('tr').dataset.rowId;
          if (event.currentTarget.checked) selectedIds.add(selectedId);
          else selectedIds.delete(selectedId);
          notifySelection();
        });
        selectionCell.appendChild(checkbox);
        tr.appendChild(selectionCell);
        for (var columnIndex = 0; columnIndex < columns.length; columnIndex++) {
          column = columns[columnIndex];
          cell = doc.createElement('td');
          value = getValue(row, column.key);
          rendered = column.render ? column.render(value, row) : value;
          cell.textContent = rendered == null ? '' : String(rendered);
          tr.appendChild(cell);
        }
        if (typeof cfg.onRowSelect === 'function') {
          (function (selectedRecord) {
            tr.addEventListener('click', function (event) {
              if (event.target.closest('input,button,a,select')) return;
              cfg.onRowSelect(clone(selectedRecord), event);
            });
          })(row);
        }
        fragment.appendChild(tr);
      }
      var bottomSpacer = spacerRow((pageRows.length - windowRange.end) * rowHeight);
      if (bottomSpacer) fragment.appendChild(bottomSpacer);
      tbody.replaceChildren(fragment);
    }

    function renderHeader() {
      thead.textContent = '';
      var row = doc.createElement('tr');
      var selectCell = doc.createElement('th');
      var selectAll = doc.createElement('input');
      selectAll.type = 'checkbox';
      selectAll.setAttribute('aria-label', 'Select all rows on this page');
      selectAll.checked = pageRows.length > 0 && pageRows.every(function (item, index) {
        return selectedIds.has(rowId(item, index));
      });
      selectAll.addEventListener('change', function () {
        pageRows.forEach(function (item, index) {
          var id = rowId(item, index);
          if (selectAll.checked) selectedIds.add(id);
          else selectedIds.delete(id);
        });
        notifySelection();
        renderRows();
      });
      selectCell.appendChild(selectAll);
      row.appendChild(selectCell);
      columns.forEach(function (column) {
        var th = doc.createElement('th');
        if (column.sort === false) {
          th.textContent = column.label;
        } else {
          var button = doc.createElement('button');
          button.type = 'button';
          button.className = 'bt bt-os bt-s';
          button.textContent = column.label + (sort.key === column.key ? (sort.direction === 'asc' ? ' ▲' : ' ▼') : '');
          button.addEventListener('click', function () {
            if (sort.key === column.key) sort.direction = sort.direction === 'asc' ? 'desc' : 'asc';
            else sort = { key: column.key, direction: 'asc' };
            page = 0;
            scroller.scrollTop = 0;
            if (localMode) {
              pageRows = activeLocalRows();
              render();
            } else {
              loadPage(0).catch(function () {});
            }
          });
          th.appendChild(button);
        }
        row.appendChild(th);
      });
      thead.appendChild(row);
    }

    function render() {
      var pages = Math.max(1, Math.ceil(total / pageSize));
      if (page >= pages) page = pages - 1;
      renderHeader();
      renderRows();
      pageLabel.textContent = 'Page ' + (page + 1) + ' of ' + pages + ' · ' + total + ' records';
      previousButton.disabled = loading || page <= 0;
      nextButton.disabled = loading || page >= pages - 1;
      notifySelection();
    }

    function cachePageRows() {
      var seen = new Set();
      pageRows.forEach(function (row, index) {
        var id = rowId(row, index);
        if (seen.has(id)) throw new Error('DataGrid rows must have unique keyField values');
        seen.add(id);
        rowCache.set(id, row);
      });
    }

    async function loadPage(nextPage) {
      if (destroyed) throw new Error('DataGrid has been destroyed');
      var pageCount = Math.max(1, Math.ceil(total / pageSize));
      var requestedPage = Math.max(0, Math.min(Math.floor(Number(nextPage) || 0), pageCount - 1));
      if (localMode) {
        page = requestedPage;
        pageRows = activeLocalRows();
        cachePageRows();
        status.textContent = total + ' records';
        render();
        return { rows: pageRows.slice(), total: total, page: page };
      }
      var currentRequest = ++requestId;
      if (controller) controller.abort();
      controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      loading = true;
      status.textContent = 'Loading page ' + (requestedPage + 1) + '…';
      render();
      try {
        var result = await cfg.fetchPage({
          page: requestedPage,
          pageSize: pageSize,
          sort: clone(sort),
          filters: clone(filters),
          signal: controller ? controller.signal : undefined
        });
        if (destroyed || currentRequest !== requestId) return { stale: true };
        if (!result || !Array.isArray(result.rows) || !isFinite(Number(result.total)) || Number(result.total) < 0) {
          throw new TypeError('fetchPage must return { rows: Array, total: non-negative number }');
        }
        var availablePages = Math.max(1, Math.ceil(Number(result.total) / pageSize));
        if (requestedPage >= availablePages && requestedPage > 0) {
          loading = false;
          return loadPage(availablePages - 1);
        }
        pageRows = result.rows.map(clone);
        total = Number(result.total);
        page = requestedPage;
        loading = false;
        cachePageRows();
        status.textContent = total + ' records loaded';
        render();
        return { rows: pageRows.slice(), total: total, page: page };
      } catch (error) {
        if (destroyed || currentRequest !== requestId) return { stale: true };
        loading = false;
        status.textContent = 'Unable to load records: ' + (error.message || String(error));
        render();
        if (typeof cfg.onError === 'function') cfg.onError(error);
        throw error;
      }
    }

    function parseBulkValue(value, column) {
      if (column.type === 'number') {
        var number = Number(value);
        if (!isFinite(number)) throw new TypeError('Enter a valid number for ' + column.label);
        return number;
      }
      if (column.type === 'boolean') {
        var booleanValue = String(value).toLowerCase();
        if (booleanValue !== 'true' && booleanValue !== 'false') throw new TypeError('Enter true or false for ' + column.label);
        return booleanValue === 'true';
      }
      return value;
    }

    async function bulkEdit(patch) {
      if (!selectedIds.size) throw new Error('Select at least one row to bulk edit');
      if (!patch || typeof patch !== 'object' || Array.isArray(patch) || !Object.keys(patch).length) {
        throw new TypeError('Bulk edit requires a non-empty patch object');
      }
      if (!localMode && typeof cfg.onBulkEdit !== 'function') {
        throw new Error('Server-paged grids require onBulkEdit to persist bulk changes');
      }
      var ids = Array.from(selectedIds);
      var originals = new Map();
      var localIndices = new Map();
      ids.forEach(function (id) {
        var record = rowCache.get(id);
        if (!record) throw new Error('A selected row is no longer loaded');
        if (getValue(record, keyField) == null) throw new Error('Bulk editing requires a stable keyField on every row');
        originals.set(id, clone(record));
        localIndices.set(id, localMode ? localRows.indexOf(record) : -1);
      });
      var updated = ids.map(function (id) {
        var record = clone(originals.get(id));
        if (!record) return null;
        Object.keys(patch).forEach(function (key) { setValue(record, key, patch[key]); });
        return { id: id, record: record };
      }).filter(Boolean);
      updated.forEach(function (item) {
        rowCache.set(item.id, item.record);
        if (localMode && localIndices.get(item.id) >= 0) localRows[localIndices.get(item.id)] = item.record;
        var pageIndex = pageRows.findIndex(function (record, index) { return rowId(record, index) === item.id; });
        if (pageIndex >= 0) pageRows[pageIndex] = item.record;
      });
      renderRows();
      status.textContent = 'Saving changes for ' + updated.length + ' selected rows…';
      try {
        if (typeof cfg.onBulkEdit === 'function') {
          await cfg.onBulkEdit({
            ids: ids.slice(),
            patch: clone(patch),
            records: updated.map(function (item) { return clone(item.record); }),
            page: page
          });
        }
        selectedIds.clear();
        if (!localMode) await loadPage(page);
        else {
          status.textContent = total + ' records · changes saved';
          render();
        }
        return { ids: ids, patch: clone(patch), records: updated.map(function (item) { return clone(item.record); }) };
      } catch (error) {
        ids.forEach(function (id) {
          var original = originals.get(id);
          if (!original) return;
          rowCache.set(id, original);
          if (localMode && localIndices.get(id) >= 0) localRows[localIndices.get(id)] = original;
          var pageIndex = pageRows.findIndex(function (item, index) { return rowId(item, index) === id; });
          if (pageIndex >= 0) pageRows[pageIndex] = original;
        });
        status.textContent = 'Bulk edit failed: ' + (error.message || String(error));
        render();
        if (typeof cfg.onError === 'function') cfg.onError(error);
        throw error;
      }
    }

    bulkApply.addEventListener('click', function () {
      var column = columns.find(function (item) { return item.key === bulkField.value; });
      if (!column) return;
      var patch = {};
      try {
        patch[column.key] = parseBulkValue(bulkValue.value, column);
        bulkEdit(patch).catch(function () {});
      } catch (error) {
        status.textContent = error.message || String(error);
      }
    });
    scroller.addEventListener('scroll', renderRows);
    previousButton.addEventListener('click', function () { loadPage(page - 1).catch(function () {}); });
    nextButton.addEventListener('click', function () { loadPage(page + 1).catch(function () {}); });

    if (localMode) {
      updateLocalTotal();
      pageRows = activeLocalRows();
      cachePageRows();
      render();
    } else {
      render();
      ready = loadPage(0);
      ready.catch(function () {});
    }

    api = {
      el: root,
      ready: ready,
      loadPage: loadPage,
      setRows: function (rows) {
        if (!localMode) throw new Error('setRows is only available in local mode');
        if (!Array.isArray(rows)) throw new TypeError('setRows requires an array');
        localRows = rows.map(clone);
        updateLocalTotal();
        page = 0;
        selectedIds.clear();
        rowCache.clear();
        pageRows = activeLocalRows();
        cachePageRows();
        status.textContent = total + ' records';
        render();
        return api;
      },
      setPageSize: function (size) {
        size = Math.floor(Number(size));
        if (!isFinite(size) || size < 1) throw new RangeError('pageSize must be a positive number');
        pageSize = size;
        page = 0;
        scroller.scrollTop = 0;
        return localMode ? Promise.resolve(loadPage(0)) : loadPage(0);
      },
      setSort: function (key, direction) {
        if (key && !columns.some(function (column) { return column.key === key; })) throw new Error('Unknown sort column: ' + key);
        sort = { key: key || null, direction: direction === 'desc' ? 'desc' : 'asc' };
        page = 0;
        return localMode ? Promise.resolve(loadPage(0)) : loadPage(0);
      },
      setFilters: function (value) {
        filters = clone(value || {});
        updateLocalTotal();
        page = 0;
        return localMode ? Promise.resolve(loadPage(0)) : loadPage(0);
      },
      getState: function () {
        return { page: page, pageSize: pageSize, total: total, sort: clone(sort), filters: clone(filters), loading: loading, selected: Array.from(selectedIds) };
      },
      selected: function () {
        return Array.from(selectedIds).map(function (id) { return clone(rowCache.get(id)); }).filter(Boolean);
      },
      clearSelection: function () { selectedIds.clear(); notifySelection(); renderRows(); return api; },
      bulkEdit: bulkEdit,
      destroy: function () {
        destroyed = true;
        requestId++;
        if (controller) controller.abort();
        root.remove();
      }
    };
    return api;
  }

  return { create: create };

  })();

  function create(target, options) {
    var cfg = {};
    if (options) {
      for (var k in options) {
        if (Object.prototype.hasOwnProperty.call(options, k)) cfg[k] = options[k];
      }
    }
    if (cfg.idKey != null && cfg.keyField == null) cfg.keyField = cfg.idKey;
    if (cfg.keyField != null && cfg.idKey == null) cfg.idKey = cfg.keyField;
    var useVirtual =
      typeof cfg.fetchPage === "function" ||
      cfg.virtual === true ||
      (cfg.viewportHeight != null && cfg.viewportHeight !== false);
    if (useVirtual) return virtualApi.create(target, cfg);
    return matrixApi.create(target, cfg);
  }

  var out = { create: create };
  if (matrixApi.operators) out.operators = matrixApi.operators;
  return out;
})();

if (typeof module !== "undefined" && module.exports) module.exports = BareMetal.DataGrid;
