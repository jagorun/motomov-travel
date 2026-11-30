/* Витрина поездки в Таиланд: читает data/thailand/*.json. Цифры не выдумываем. */
(function () {
  "use strict";

  const DATA = "data/thailand/";
  const CHECK_LABEL = "проверка 30.11.2026";
  const DEST_LABEL = {
    ko_samet: "Ко Самет",
    ko_chang: "Ко Чанг",
    pattaya: "Паттайя",
    ko_larn: "Ко Лан"
  };
  const CHART_COLORS = ["#2c6b3c", "#b8860b", "#3d6b8a", "#8a3d5c", "#5c645c", "#4a8a3d", "#8a5a2b", "#2f5d8a"];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(n) {
    if (n == null || n === "" || Number.isNaN(Number(n))) return "—";
    return Number(n).toLocaleString("ru-RU") + " ₽";
  }

  function sourceLine(url, extra) {
    if (!url && !extra) return "";
    const link = url
      ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>`
      : "";
    const bits = [link, extra, CHECK_LABEL].filter(Boolean);
    return `<p class="source">Источник: ${bits.join(" · ")}</p>`;
  }

  function sourcesFrom(obj) {
    if (!obj) return "";
    const urls = [obj.source, obj.source_2, obj.public_page].filter(Boolean);
    const unique = [];
    urls.forEach((u) => { if (unique.indexOf(u) === -1) unique.push(u); });
    if (!unique.length) return sourceLine(null);
    return unique.map((u, i) => (i === 0 ? sourceLine(u) : sourceLine(u, "доп. ссылка"))).join("");
  }

  async function getJson(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(path + " → " + res.status);
    return res.json();
  }

  function nightsLabel(q) {
    if (Array.isArray(q.nights_requested)) return q.nights_requested.join(" или ") + " ночей";
    if (Array.isArray(q.nights)) return q.nights.join(", ") + " ночей";
    return (q.nights || q.nights_requested || "15–16") + " ночей";
  }

  function bagPackages(packages) {
    return (packages || []).filter((p) => p.baggage !== false);
  }

  function renderSummary(tours, comparison) {
    const q = tours.query || {};
    const fl = tours.flights || {};
    const packs = bagPackages(tours.packages);
    const main = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && !p.combo && p.id_price === "121129438237");
    const top = ((comparison.top3_15_or_16_nights_in_window) || [])[0];
    const rows = [
      ["Поездка", q.travel_window || "06.02.2027 — 21 или 22.02.2027"],
      ["Желаемый вылет", q.preferred_departure || "06.02.2027"],
      ["Длительность", nightsLabel(q)],
      ["Состав", (q.adults || 2) + " взрослых"],
      ["Оператор", q.operator || "Библио-Глобус"]
    ];
    if (fl.outbound) {
      rows.push(["Туда", `${fl.outbound.flight || "SU270"} ${fl.outbound.depart_local || ""} → ${fl.outbound.arrive_local || ""}`]);
    }
    if (fl.inbound) {
      rows.push(["Обратно", `${fl.inbound.flight || "SU271"} ${fl.inbound.depart_local || ""} → ${fl.inbound.arrive_local || ""}`]);
    }
    if (main) {
      rows.push(["Вылет 06.02, 15 ночей, Паттайя (багаж)", money(main.price_for_two_rub) + `, обратно ${main.moscow_back}`]);
    }
    if (top) {
      rows.push(["Лидер топ-3 (15/16 ночей, окно 21/22)", money(top.total_rub_for_two) + " — " + top.title]);
    }
    const kv = rows
      .map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`)
      .join("");
    const logic = fl.logic_note ? `<p class="muted tip" style="margin-top:.7rem">${esc(fl.logic_note)}</p>` : "";
    const src = (fl.outbound ? sourcesFrom(fl.outbound) : "") + (main ? sourcesFrom(main) : "");
    return kv + logic + src;
  }

  function renderTours(tours) {
    const packs = bagPackages(tours.packages);
    const form = tours.search_form_url
      ? `<p class="muted">Форма поиска оператора: <a href="${esc(tours.search_form_url)}" target="_blank" rel="noopener noreferrer">открыть на bgoperator.ru</a></p>`
      : "";
    const groups = [];
    const seen = new Map();
    packs.forEach((p) => {
      if (!seen.has(p.id_price)) {
        seen.set(p.id_price, []);
        groups.push({ id: p.id_price, name: p.route || p.name_ru, items: seen.get(p.id_price) });
      }
      seen.get(p.id_price).push(p);
    });

    const tables = groups.map((g) => {
      const rows = g.items
        .sort((a, b) => (a.departure_date + String(a.nights)).localeCompare(b.departure_date + String(b.nights)))
        .map((p) => {
          const cls = (p.departure_date === "06.02.2027" && p.nights === 15)
            ? "preferred"
            : (p.in_window_21_22 ? "in-window" : "");
          const badge = p.in_window_21_22
            ? `<span class="badge-ok">окно 21/22</span>`
            : `<span class="badge-no">вне окна</span>`;
          const hotel = (p.cheapest && (p.cheapest.split || p.cheapest.hotel_name)) || "—";
          const quota = p.cheapest && p.cheapest.quota != null ? p.cheapest.quota : "—";
          return `<tr class="${cls}">
            <td>${esc(p.departure_date)}</td>
            <td class="num">${esc(p.nights)}</td>
            <td class="num">${esc(money(p.price_for_two_rub))}</td>
            <td>${esc(p.moscow_back || "—")} ${badge}</td>
            <td>${esc(hotel)}${p.cheapest && p.cheapest.room ? " · " + esc(p.cheapest.room) : ""}</td>
            <td class="num">${esc(quota)}</td>
          </tr>`;
        })
        .join("");
      const src = g.items[0] ? sourcesFrom(g.items[0]) : "";
      return `<div class="wx-item" style="margin-top:1rem">
        <h3>${esc(g.name)}</h3>
        <p class="muted tip">id ${esc(g.id)} · цены за двоих, первая страница выдачи, багаж включён</p>
        <table class="price-table">
          <thead><tr><th>Вылет</th><th class="num">Ночей</th><th class="num">За двоих</th><th>Прилёт в Москву</th><th>Минимум (отель)</th><th class="num">Квота</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${src}
      </div>`;
    }).join("");

    const flight = tours.flight_only || {};
    const flightBlock = `<div class="rank-card">
      <p class="rank">ТОЛЬКО ПЕРЕЛЁТ</p>
      <h3>Опция на сайте BG есть, цены в этом проходе нет</h3>
      <p class="muted">${esc(flight.blocked || "Цена не получена.")}</p>
      ${flight.source ? sourceLine(flight.source) : ""}
    </div>`;
    return form + `<p class="muted">Подсветка: вылет 06.02 и 15 ночей (прилёт 22.02) — предпочтительный слот; зелёные строки — прилёт 21 или 22 февраля. 16 ночей при вылете 06.02 дают прилёт 23.02.</p>` + tables + flightBlock;
  }

  function formatAt(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("ru-RU", { timeZone: "Europe/Moscow", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " Europe/Moscow";
  }

  function renderStats(hist) {
    const series = (hist.series || []).filter((s) => s.tracked !== false);
    const fx = hist.fx || {};
    const tableRows = series.map((s) => {
      const pts = s.points || [];
      const last = pts[pts.length - 1];
      const prev = pts.length > 1 ? pts[pts.length - 2] : null;
      let delta = "— (первая точка)";
      if (prev && last && prev.price_for_two_rub != null && last.price_for_two_rub != null) {
        const d = last.price_for_two_rub - prev.price_for_two_rub;
        delta = (d > 0 ? "+" : "") + money(d);
      }
      const badge = s.in_window ? `<span class="badge-ok">окно 21/22</span>` : `<span class="badge-no">вне окна</span>`;
      return `<tr>
        <td>${esc(s.label)} ${badge}</td>
        <td class="num">${esc(money(s.last_price_for_two_rub))}</td>
        <td class="num">${esc(delta)}</td>
        <td>${esc(formatAt(s.last_checked_at))}</td>
        <td class="num">${esc(pts.length)}</td>
      </tr>`;
    }).join("");

    const chart = renderChart(series);
    return `<p class="muted">${esc(hist.note || "История цен по ключевым вариантам из price_history.json.")}</p>
      <p class="muted tip">Обновление: <code>python3 scripts/check_prices.py</code> из корня репозитория. Новая точка пишется только если цена изменилась, иначе обновляется дата проверки.</p>
      <div class="kv"><span>USD / EUR / THB (ЦБ, дата курса ${esc(fx.cbr_date || "—")})</span><b>${esc(fx.usd_rub)} / ${esc(fx.eur_rub)} / ${esc(fx.thb_rub)}</b></div>
      ${sourceLine(fx.source)}
      <table class="price-table">
        <caption>Ключевые варианты (за двоих, ₽)</caption>
        <thead><tr><th>Вариант</th><th class="num">Последняя цена</th><th class="num">Δ к предыдущей точке</th><th>Проверено</th><th class="num">Точек</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
      ${chart}`;
  }

  function renderChart(series) {
    const width = 760, height = 280, padL = 64, padR = 16, padT = 16, padB = 48;
    const allPoints = [];
    series.forEach((s, i) => {
      (s.points || []).forEach((p) => {
        if (p.at && p.price_for_two_rub != null) {
          allPoints.push({ t: new Date(p.at).getTime(), y: p.price_for_two_rub, i, label: s.label });
        }
      });
    });
    if (!allPoints.length) {
      return `<p class="muted tip">В price_history.json пока нет точек для графика.</p>`;
    }
    const times = allPoints.map((p) => p.t);
    const ys = allPoints.map((p) => p.y);
    let tMin = Math.min.apply(null, times);
    let tMax = Math.max.apply(null, times);
    if (tMin === tMax) {
      tMin -= 24 * 3600 * 1000;
      tMax += 24 * 3600 * 1000;
    }
    const yMin0 = Math.min.apply(null, ys);
    const yMax0 = Math.max.apply(null, ys);
    const pad = Math.max(2000, Math.round((yMax0 - yMin0) * 0.12) || 2000);
    const yMin = Math.max(0, yMin0 - pad);
    const yMax = yMax0 + pad;
    const xOf = (t) => padL + ((t - tMin) / (tMax - tMin)) * (width - padL - padR);
    const yOf = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * (height - padT - padB);

    const ticks = 4;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const val = yMin + (yMax - yMin) * (i / ticks);
      const y = yOf(val);
      grid += `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="rgba(44,107,60,.15)" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#5c645c">${esc(Math.round(val).toLocaleString("ru-RU"))}</text>`;
    }

    const lines = series.map((s, i) => {
      const pts = (s.points || []).filter((p) => p.at && p.price_for_two_rub != null);
      if (!pts.length) return "";
      const color = CHART_COLORS[i % CHART_COLORS.length];
      const d = pts.map((p, idx) => {
        const x = xOf(new Date(p.at).getTime());
        const y = yOf(p.price_for_two_rub);
        return (idx ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }).join(" ");
      const dots = pts.map((p) => {
        const x = xOf(new Date(p.at).getTime());
        const y = yOf(p.price_for_two_rub);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${color}"><title>${esc(s.label)}: ${esc(money(p.price_for_two_rub))}</title></circle>`;
      }).join("");
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" />${dots}`;
    }).join("");

    const legend = series.map((s, i) => {
      const color = CHART_COLORS[i % CHART_COLORS.length];
      return `<span><i style="background:${color}"></i>${esc(s.label)}</span>`;
    }).join("");

    const onePoint = allPoints.length === series.filter((s) => (s.points || []).length).length;
    const hint = onePoint
      ? `<p class="muted tip">Пока по каждой серии одна съёмка — линия появится со второй точки. Сейчас на графике отмечены стартовые цены 30.11.2026.</p>`
      : "";

    return `<div class="chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="280" role="img" aria-label="Динамика цен за двоих">
        <rect x="0" y="0" width="${width}" height="${height}" fill="transparent" />
        ${grid}
        ${lines}
      </svg>
      <div class="chart-legend">${legend}</div>
      ${hint}
    </div>`;
  }

  function renderTransport(tr) {
    const fx = tr.fx || {};
    const fxLine = `<p class="muted">Курс ЦБ: 1 THB = ${esc(fx.thb_rub)} ₽, дата курса ${esc(fx.cbr_date || "—")} (снято ${esc(fx.timestamp_msk || "")}). Пересчёт справочный.</p>${sourceLine(fx.source)}`;
    const routes = (tr.routes || [])
      .map((r) => {
        const opts = (r.options || [])
          .map((o) => {
            const price =
              o.price_thb_adult != null
                ? `${esc(o.price_thb_adult)} ฿ ≈ ${esc(money(o.price_rub_adult_converted))} / взр.`
                : "цену на странице не нашли";
            const time = [o.depart, o.arrive].filter(Boolean).join(" → ");
            return `<div class="hotel static">
              <div>
                <p><b>${esc(o.mode)}</b></p>
                <p class="muted">${esc(time)}${o.duration ? " · " + esc(o.duration) : ""}</p>
                ${o.pickup ? `<p class="muted">Посадка: ${esc(o.pickup)}</p>` : ""}
                ${o.includes ? `<p class="muted">${esc(o.includes)}</p>` : ""}
                ${o.valid_note ? `<p class="muted">${esc(o.valid_note)}</p>` : ""}
                ${sourcesFrom(o)}
              </div>
              <div class="price">${esc(price)}</div>
            </div>`;
          })
          .join("");
        let extras = "";
        if (Array.isArray(r.extras) && r.extras.length) {
          extras = r.extras
            .map((e) => {
              const p = e.price_thb != null ? `${e.price_thb} ฿` : "";
              return `<p class="muted">${esc(e.name || "доплата")}${p ? " — " + esc(p) : ""}${e.updated ? " (обновлено " + esc(e.updated) + ")" : ""}</p>${sourceLine(e.source)}`;
            })
            .join("");
        }
        return `<div class="wx-item" style="margin-top:1rem">
          <h3>${esc(r.from)} → ${esc(r.to)}</h3>
          ${opts}${extras}
        </div>`;
      })
      .join("");
    return fxLine + routes;
  }

  function hotelPrice(h) {
    if (h.price_per_night_rub != null) return money(h.price_per_night_rub) + " / ночь";
    if (h.price_per_night_rub_converted != null) {
      const eur = h.price_per_night_eur != null ? ` (€${h.price_per_night_eur}, курс ЦБ ${h.fx && h.fx.cbr_date ? h.fx.cbr_date : "2026-11-28"})` : "";
      return "≈ " + money(h.price_per_night_rub_converted) + " / ночь" + eur;
    }
    return "цену не сняли";
  }

  function renderHotels(hotels) {
    const note = `<p class="muted">${esc(hotels.source_used || "")}</p>
      <p class="muted tip">Даты ориентира: ${esc((hotels.dates && hotels.dates.checkin) || "2027-02-07")} — ${esc((hotels.dates && hotels.dates.checkout) || "2027-02-22")}, ${esc((hotels.dates && hotels.dates.adults) || 2)} взрослых, ${esc((hotels.dates && hotels.dates.nights) || 15)} ночей (под вылет 06.02 и 15 ночей). «Цены от» — не финальный checkout. Расстояние до пляжа однозначно не извлечено. Очень низкие «от» могут быть нетипичным номером.</p>`;
    const blocks = Object.keys(hotels.hotels || {})
      .map((key) => {
        const list = hotels.hotels[key] || [];
        const items = list
          .map((h) => {
            const rating =
              h.rating != null
                ? `оценка ${esc(h.rating)}${h.reviews != null ? " · " + esc(h.reviews) + " отзывов" : ""}`
                : "оценка в выдаче не извлечена";
            const name = h.link
              ? `<a class="hotel-link" href="${esc(h.link)}" target="_blank" rel="noopener noreferrer">${esc(h.name)}</a>`
              : esc(h.name);
            return `<div class="hotel static">
              <div>
                <p>${name}</p>
                <p class="muted">${rating}</p>
                ${sourcesFrom(h)}
              </div>
              <div class="price">${esc(hotelPrice(h))}</div>
            </div>`;
          })
          .join("");
        return `<div class="wx-item" style="margin-top:1rem"><h3>${esc(DEST_LABEL[key] || key)}</h3>${items || "<p class=\"muted\">Список пуст.</p>"}</div>`;
      })
      .join("");
    return note + blocks;
  }

  function renderWeather(w) {
    const climate = Object.entries(w.regions || {})
      .map(([key, r]) => {
        const title = key === "koh_chang" ? "Ко Чанг / Трат" : "Паттайя и Ко Самет (верхний залив)";
        return `<div class="wx-item">
          <h3>${esc(title)}</h3>
          <div class="kv"><span>Днём / ночью (норма)</span><b>${esc(r.high_c)} / ${esc(r.low_c)} °C</b></div>
          <div class="kv"><span>Осадки</span><b>${esc(r.rain_mm)} мм, ~${esc(r.rain_days)} дней</b></div>
          <div class="kv"><span>Море (норма)</span><b>${esc(r.sea_c)} °C</b></div>
          ${r.note ? `<p class="muted">${esc(r.note)}</p>` : ""}
          ${sourceLine(r.source)}
        </div>`;
      })
      .join("");
    const seaItems = Object.entries(w.sea_temperature_10y || {})
      .map(([key, s]) => {
        if (typeof s === "string") {
          return `<div class="kv"><span>${esc(DEST_LABEL[key] || key)}</span><b>${esc(s)}</b></div>`;
        }
        const extra = s.feb2026_avg_c != null ? ` (фев. 2026: ${s.feb2026_avg_c} °C)` : "";
        return `<div class="kv"><span>${esc(DEST_LABEL[key] || key)}</span><b>${esc(s.avg_c)} °C${esc(extra)}</b></div>` + sourceLine(s.source);
      })
      .join("");
    const archive = (w.open_meteo_february_2026 || [])
      .map((p) => `<div class="hotel static">
          <div>
            <p><b>${esc(p.place)}</b></p>
            <p class="muted">средняя ${esc(p.mean_c)} °C · мин/макс дня ${esc(p.avg_min_c)}–${esc(p.avg_max_c)} · осадки ${esc(p.precip_sum_mm)} мм, ${esc(p.days_ge_1mm)} дней ≥1 мм</p>
            ${sourceLine(p.source)}
          </div>
        </div>`)
      .join("");
    const seaNote = w.sea_conditions_qualitative
      ? `<p class="muted" style="margin-top:.7rem">${esc(w.sea_conditions_qualitative.pattaya_samet_larn || "")}</p>
         <p class="muted">${esc(w.sea_conditions_qualitative.koh_chang || "")}</p>`
      : "";
    return (
      `<p class="muted">${esc(w.climate_normals_note || "")}</p>${sourceLine(w.climate_source)}` +
      climate +
      `<h3 style="margin-top:1rem">Температура моря, 10-летняя витрина февраля</h3>` +
      seaItems +
      `<h3 style="margin-top:1rem">Архив Open-Meteo, февраль 2026</h3>
       <p class="muted tip">Это факт прошлого февраля, не прогноз на 2027.</p>` +
      archive +
      seaNote
    );
  }

  function renderCompare(cmp) {
    const exact = cmp.if_depart_exactly_06_02_15_nights || {};
    const cheap = cmp.cheapest_in_window_any_nights || {};
    return `<p class="muted">${esc(cmp.flight_logic || "")}</p>
      <p class="muted">${esc(cmp.note_16_nights_on_06_02 || "")}</p>
      <div class="rank-card">
        <p class="rank">ВЫЛЕТ ИМЕННО 06.02, 15 НОЧЕЙ</p>
        <h3>${esc(exact.title || "")}</h3>
        <p class="price">${esc(money(exact.total_rub_for_two))}</p>
        ${exact.includes ? `<p class="split">${esc(exact.includes)}</p>` : ""}
        ${exact.note ? `<p class="muted">${esc(exact.note)}</p>` : ""}
        ${sourcesFrom(exact)}
      </div>
      <div class="rank-card">
        <p class="rank">САМЫЙ ДЕШЁВЫЙ В ОКНЕ 21/22 (не 15–16 ночей)</p>
        <h3>${esc(cheap.title || "")}</h3>
        <p class="price">${esc(money(cheap.total_rub_for_two))}</p>
        ${cheap.includes ? `<p class="split">${esc(cheap.includes)}</p>` : ""}
        ${cheap.note ? `<p class="muted">${esc(cheap.note)}</p>` : ""}
        ${sourcesFrom(cheap)}
      </div>
      <p class="muted">${esc(cmp.diy_note || "")}</p>
      <div class="kv"><span>Тур BG только в Бангкок</span><b>${esc(cmp.bg_bangkok_only_tour || "не найден")}</b></div>
      ${sourceLine(null)}`;
  }

  function renderTop3(cmp) {
    const items = cmp.top3_15_or_16_nights_in_window || [];
    const cards = items
      .map((t) => {
        const pros = (t.pros || []).map((x) => `<li>${esc(x)}</li>`).join("");
        const cons = (t.cons || []).map((x) => `<li>${esc(x)}</li>`).join("");
        return `<div class="rank-card">
          <p class="rank">#${esc(t.rank)}</p>
          <h3>${esc(t.title)}</h3>
          <p class="price">${esc(money(t.total_rub_for_two))} за двоих${t.per_person_rub != null ? " · " + esc(money(t.per_person_rub)) + " / чел." : ""}</p>
          ${t.includes ? `<p class="split">${esc(t.includes)}</p>` : ""}
          <p class="muted">Заселение ${esc(t.arrival_hotel_start || "—")} · выезд ${esc(t.checkout || "—")} · квота ${esc(t.quota != null ? t.quota : "—")}</p>
          <div class="proscons">
            <div><p><b>Плюсы</b></p><ul>${pros || "<li>—</li>"}</ul></div>
            <div><p><b>Минусы</b></p><ul>${cons || "<li>—</li>"}</ul></div>
          </div>
          ${sourcesFrom(t)}
        </div>`;
      })
      .join("");
    return cards || "<p class=\"muted\">Нет вариантов в окне.</p>";
  }

  function renderGaps(tours, hotels, comparison) {
    const items = [];
    items.push("«Только перелёт» на bgoperator.ru есть, но API с curl отвечает ошибкой. Цену авиабилетов BG не получили — поэтому DIY-итог «билет + свои отели» не считается.");
    items.push("Отдельного тура BG «только Бангкок» нет; прямых туров на Ко Лан нет. Самет и Чанг — только комбо.");
    if (hotels.hotelsearch_tool) items.push("HotelSearch: " + hotels.hotelsearch_tool);
    items.push("Оценки и расстояние до пляжа из Google Hotel Search в этом проходе однозначно не извлечены.");
    items.push("Выдача BG по f7=N ограничена первой страницей.");
    if (comparison.diy_note) items.push(comparison.diy_note);
    return `<ul class="gap-list">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` +
      (tours.tickets_form_url ? sourceLine(tours.tickets_form_url) : "");
  }

  function showError(msg) {
    ["summary-body","tours-body","stats-body","transport-body","hotels-body","weather-body","compare-body","top3-body","gaps-body"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<p class="empty">${esc(msg)}</p>`;
    });
  }

  async function boot() {
    try {
      const [tours, hotels, transport, weather, history, comparison] = await Promise.all([
        getJson(DATA + "tours.json"),
        getJson(DATA + "hotels.json"),
        getJson(DATA + "transport.json"),
        getJson(DATA + "weather.json"),
        getJson(DATA + "price_history.json"),
        getJson(DATA + "comparison.json")
      ]);
      const set = (id, html) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
      };
      set("summary-body", renderSummary(tours, comparison));
      set("tours-body", renderTours(tours));
      set("stats-body", renderStats(history));
      set("transport-body", renderTransport(transport));
      set("hotels-body", renderHotels(hotels));
      set("weather-body", renderWeather(weather));
      set("compare-body", renderCompare(comparison));
      set("top3-body", renderTop3(comparison));
      set("gaps-body", renderGaps(tours, hotels, comparison));
    } catch (err) {
      showError("Не удалось загрузить JSON раздела: " + (err && err.message ? err.message : err));
    }
  }

  boot();
})();
