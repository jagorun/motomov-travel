/* Интерактивные графики цен: оси в ₽ и датах, легенда, подсказка на наведении и тапе. */
(function (global) {
  "use strict";
  const COLORS = ["#2c6b3c", "#b8860b", "#3d6b8a", "#8a3d5c", "#5c645c", "#4a8a3d", "#8a5a2b", "#2f5d8a", "#6b3c8a", "#2c6b6b"];
  const HISTORY_NOTE = "История копится с 30.11.2026 (Europe/Moscow). Проверка примерно раз в два дня: новая точка на графике появляется, только если цена изменилась.";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function money(n) {
    if (n == null || n === "" || Number.isNaN(Number(n))) return "—";
    return Number(n).toLocaleString("ru-RU") + " ₽";
  }
  function fmtDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso || "—");
    return d.toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow", day: "2-digit", month: "2-digit", year: "numeric" });
  }
  function valueOf(p, key) {
    if (!p) return null;
    if (key && p[key] != null) return p[key];
    if (p.price_for_two_rub != null) return p.price_for_two_rub;
    if (p.price_per_night_rub != null) return p.price_per_night_rub;
    return null;
  }
  function collect(series, key) {
    const out = [];
    (series || []).forEach((s, i) => {
      (s.points || []).forEach((p) => {
        const y = valueOf(p, key);
        if (p.at && y != null) out.push({ t: new Date(p.at).getTime(), y: Number(y), i, p, s });
      });
    });
    return out;
  }

  function priceDelta(points, key) {
    const pts = (points || []).filter((p) => p.at && valueOf(p, key) != null);
    if (pts.length < 2) {
      return { text: "изменение с прошлой проверки: пока не с чем сравнить (первая точка 30.11.2026)", cls: "delta delta-none", diff: null };
    }
    const last = valueOf(pts[pts.length - 1], key);
    const prev = valueOf(pts[pts.length - 2], key);
    const d = last - prev;
    const sign = d > 0 ? "+" : "";
    const word = d > 0 ? "дороже" : (d < 0 ? "дешевле" : "без изменений");
    return {
      text: "с прошлой проверки: " + (d === 0 ? "без изменений" : sign + money(d) + " (" + word + ")"),
      cls: "delta " + (d > 0 ? "delta-up" : (d < 0 ? "delta-down" : "delta-none")),
      diff: d
    };
  }

  function sparkline(points, key) {
    const pts = (points || []).filter((p) => p.at && valueOf(p, key) != null)
      .map((p) => ({ t: new Date(p.at).getTime(), y: Number(valueOf(p, key)) }));
    if (!pts.length) return `<span class="spark spark-empty" title="Нет точек">нет графика</span>`;
    const w = 88, h = 28, pad = 3;
    const ys = pts.map((p) => p.y);
    const ts = pts.map((p) => p.t);
    let tMin = Math.min.apply(null, ts), tMax = Math.max.apply(null, ts);
    if (tMin === tMax) { tMin -= 86400000; tMax += 86400000; }
    let yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
    if (yMin === yMax) { yMin -= 1; yMax += 1; }
    const xOf = (t) => pad + ((t - tMin) / (tMax - tMin)) * (w - pad * 2);
    const yOf = (y) => pad + (1 - (y - yMin) / (yMax - yMin)) * (h - pad * 2);
    const d = pts.map((p, i) => (i ? "L" : "M") + xOf(p.t).toFixed(1) + " " + yOf(p.y).toFixed(1)).join(" ");
    const last = pts[pts.length - 1];
    const dots = pts.map((p) => `<circle cx="${xOf(p.t).toFixed(1)}" cy="${yOf(p.y).toFixed(1)}" r="${pts.length === 1 ? 3.2 : 1.6}" fill="#2c6b3c"/>`).join("");
    const label = pts.length === 1 ? "одна точка" : pts.length + " точек";
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><path d="${d}" fill="none" stroke="#2c6b3c" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>${dots}</svg>`;
  }

  function niceMax(v) {
    if (v <= 0) return 1;
    const exp = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / exp;
    const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
    return n * exp;
  }

  function buildChart(mount, series, opts) {
    opts = opts || {};
    const key = opts.key;
    const unit = opts.unit || "₽";
    const all = collect(series, key);
    if (!all.length) {
      mount.innerHTML = `<p class="muted tip">Нет точек для графика.</p>`;
      return;
    }
    const width = 760, height = 300, padL = 72, padR = 18, padT = 28, padB = 52;
    const times = all.map((p) => p.t);
    const ys = all.map((p) => p.y);
    let tMin = Math.min.apply(null, times), tMax = Math.max.apply(null, times);
    if (tMin === tMax) { tMin -= 3 * 86400000; tMax += 3 * 86400000; }
    const yMin0 = Math.min.apply(null, ys), yMax0 = Math.max.apply(null, ys);
    const span = Math.max(1000, yMax0 - yMin0);
    const pad = Math.max(2000, Math.round(span * 0.15));
    const yMin = Math.max(0, yMin0 - pad);
    const yMax = yMax0 + pad;
    const xOf = (t) => padL + ((t - tMin) / (tMax - tMin)) * (width - padL - padR);
    const yOf = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * (height - padT - padB);
    const ticks = 5;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const val = yMin + (yMax - yMin) * (i / ticks);
      const y = yOf(val);
      grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="rgba(44,107,60,.15)"/>`;
      grid += `<text class="axis-num" x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${esc(Math.round(val).toLocaleString("ru-RU"))}</text>`;
    }
    grid += `<text class="axis-title" x="${padL}" y="14">₽</text>`;
    const uniqDays = [];
    const daySeen = {};
    all.forEach((p) => {
      const lab = fmtDate(p.p.at);
      if (!daySeen[lab]) { daySeen[lab] = 1; uniqDays.push({ t: p.t, lab }); }
    });
    // also add padded ends if only one day
    if (uniqDays.length === 1) {
      const mid = uniqDays[0].t;
      uniqDays.unshift({ t: mid - 3 * 86400000, lab: "" });
      uniqDays.push({ t: mid + 3 * 86400000, lab: "" });
    }
    uniqDays.forEach((d) => {
      if (!d.lab) return;
      const x = xOf(d.t);
      grid += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${height - padB}" stroke="rgba(44,107,60,.08)"/>`;
      grid += `<text class="axis-num" x="${x.toFixed(1)}" y="${height - 20}" text-anchor="middle">${esc(d.lab)}</text>`;
    });
    grid += `<text class="axis-title" x="${(width / 2).toFixed(1)}" y="${height - 6}" text-anchor="middle">дата проверки (Europe/Moscow)</text>`;

    const plotted = [];
    const paths = series.map((s, i) => {
      const pts = (s.points || []).filter((p) => p.at && valueOf(p, key) != null)
        .map((p) => ({ t: new Date(p.at).getTime(), y: Number(valueOf(p, key)), at: p.at, raw: p }));
      if (!pts.length) return "";
      const color = s.color || COLORS[i % COLORS.length];
      const d = pts.map((p, idx) => `${idx ? "L" : "M"}${xOf(p.t).toFixed(1)} ${yOf(p.y).toFixed(1)}`).join(" ");
      pts.forEach((p) => plotted.push({ x: xOf(p.t), y: yOf(p.y), t: p.t, val: p.y, at: p.at, label: s.label, color, i }));
      const r = pts.length === 1 ? 6 : 4.5;
      const dots = pts.map((p) => `<circle class="chart-dot" cx="${xOf(p.t).toFixed(1)}" cy="${yOf(p.y).toFixed(1)}" r="${r}" fill="${color}" stroke="#fffcf6" stroke-width="1.5"/>`).join("");
      const sameDay = all.filter((a) => Math.abs(a.t - pts[0].t) < 86400000).length;
      const oneLabel = (pts.length === 1 && sameDay <= 2)
        ? `<text class="point-label" x="${(xOf(pts[0].t) + 8).toFixed(1)}" y="${(yOf(pts[0].y) - 8).toFixed(1)}">${esc(money(pts[0].y))}</text>`
        : "";
      return `<g data-series="${i}"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>${dots}${oneLabel}</g>`;
    }).join("");

    const legend = series.map((s, i) => {
      if (!(s.points || []).some((p) => p.at && valueOf(p, key) != null)) return "";
      return `<button type="button" class="legend-item" data-series="${i}"><i style="background:${s.color || COLORS[i % COLORS.length]}"></i>${esc(s.label)}</button>`;
    }).join("");

    const onePointOnly = all.length <= series.filter((s) => (s.points || []).some((p) => valueOf(p, key) != null)).length;
    const caption = onePointOnly
      ? "Пока по каждой серии одна проверка — точка на графике это и есть текущая цена. Линия между датами появится со второй съёмки. " + HISTORY_NOTE
      : HISTORY_NOTE;

    const uid = "c" + Math.random().toString(36).slice(2, 9);
    mount.innerHTML = `<div class="chart-wrap" id="${uid}">
      <div class="chart-stage">
        <svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${esc(opts.aria || "График цен")}">${grid}${paths}
          <line class="chart-cross" x1="0" x2="0" y1="${padT}" y2="${height - padB}" stroke="rgba(44,107,60,.35)" stroke-dasharray="3 3" visibility="hidden"/>
        </svg>
        <div class="chart-tip" hidden></div>
      </div>
      <div class="chart-legend">${legend}</div>
      <p class="muted tip">${esc(caption)}</p>
    </div>`;

    const wrap = mount.querySelector(".chart-wrap");
    const svg = wrap.querySelector("svg");
    const tip = wrap.querySelector(".chart-tip");
    const cross = wrap.querySelector(".chart-cross");
    const hidden = {};

    function redrawVisibility() {
      const pathsEls = svg.querySelectorAll("path, circle.chart-dot, text.point-label");
      // simpler: hide by legend toggle using data-series on groups — skip complex redraw; toggle opacity via legend
    }
    wrap.querySelectorAll(".legend-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.series);
        hidden[i] = !hidden[i];
        btn.classList.toggle("off", !!hidden[i]);
        const g = svg.querySelector('g[data-series="'+i+'"]');
        if (g) g.setAttribute("opacity", hidden[i] ? "0.12" : "1");
      });
    });

    function showTip(evt) {
      const rect = svg.getBoundingClientRect();
      const clientX = (evt.touches && evt.touches[0] ? evt.touches[0].clientX : evt.clientX);
      const clientY = (evt.touches && evt.touches[0] ? evt.touches[0].clientY : evt.clientY);
      const x = (clientX - rect.left) * (width / rect.width);
      const visible = plotted.filter((pt) => !hidden[pt.i]);
      if (!visible.length) return;
      let best = visible[0], bestD = Infinity;
      visible.forEach((pt) => {
        const dx = pt.x - x;
        const d = dx * dx;
        if (d < bestD) { bestD = d; best = pt; }
      });
      // also prefer closer in 2d if several at same x
      const sameX = visible.filter((pt) => Math.abs(pt.x - best.x) < 8);
      if (sameX.length > 1) {
        const y = (clientY - rect.top) * (height / rect.height);
        sameX.forEach((pt) => {
          const d = Math.abs(pt.y - y);
          if (d < Math.abs(best.y - y)) best = pt;
        });
      }
      const items = visible.filter((pt) => Math.abs(pt.t - best.t) < 12 * 3600000);
      const lines = items.map((pt) => `<div><span class="swatch" style="background:${pt.color}"></span>${esc(pt.label)}: <b>${esc(money(pt.val))}</b></div>`).join("");
      tip.innerHTML = `<p class="tip-date">${esc(fmtDate(best.at))}</p>${lines}`;
      tip.hidden = false;
      const pctX = (best.x / width) * 100;
      tip.style.left = pctX + "%";
      tip.style.top = Math.max(8, (best.y / height) * 100 - 8) + "%";
      cross.setAttribute("x1", best.x.toFixed(1));
      cross.setAttribute("x2", best.x.toFixed(1));
      cross.setAttribute("visibility", "visible");
    }
    function hideTip() {
      tip.hidden = true;
      cross.setAttribute("visibility", "hidden");
    }
    svg.addEventListener("pointermove", showTip);
    svg.addEventListener("pointerdown", showTip);
    svg.addEventListener("pointerleave", hideTip);
    svg.addEventListener("touchstart", (e) => { showTip(e); }, { passive: true });
    svg.addEventListener("touchmove", (e) => { showTip(e); }, { passive: true });
  }

  function render(target, series, opts) {
    const el = typeof target === "string" ? document.getElementById(target) : target;
    if (!el) return "";
    if (typeof target !== "string" && !(target instanceof Element)) {
      // return placeholder HTML? not used
    }
    buildChart(el, series, opts || {});
  }

  function chartBox(id, aria) {
    return `<div class="chart-host" id="${esc(id)}" data-chart="${esc(aria || "")}"><p class="muted">График…</p></div>`;
  }

  global.TravelCharts = {
    COLORS, HISTORY_NOTE, money, fmtDate, priceDelta, sparkline, render, chartBox, valueOf, collect
  };
})(window);
