/* Раздел Таиланд: читает data/thailand/*.json. Цифры не выдумываем. */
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

  function groupPackages(packages) {
    const map = new Map();
    (packages || []).forEach((p) => {
      const id = String(p.id_price);
      if (!map.has(id)) map.set(id, { meta: p, byNights: {} });
      map.get(id).byNights[p.nights] = p;
    });
    return Array.from(map.values());
  }

  function cheapest(pkg) {
    const offers = pkg.cheapest_offers || [];
    return offers[0] || null;
  }

  function comboSplit(off) {
    if (!off) return "";
    const parts = [];
    function add(dur, hotel) {
      if (dur && hotel) parts.push(`${esc(hotel)} — ${esc(dur)} н.`);
    }
    // Поля сегментов в выдаче BG различаются у комбо.
    add(off.b_duration, off.b_hotel);
    add(off.ab_duration, off.ab_hotel);
    add(off.ba_duration, off.ba_hotel);
    add(off.a_duration, off.a_hotel);
    if (off.o_duration && off.hotel_name && (off.b_duration || off.ba_duration || off.ab_duration)) {
      add(off.o_duration, off.hotel_name);
    }
    return parts.length ? parts.join("; ") : "";
  }

  function renderSummary(tours, comparison) {
    const groups = groupPackages(tours.packages);
    const cheapest13 = groups
      .map((g) => g.byNights[13])
      .filter(Boolean)
      .sort((a, b) => a.price_for_two_rub - b.price_for_two_rub)[0];
    const off = cheapest13 ? cheapest(cheapest13) : null;
    const top = (comparison.top3_by_total_for_two_13_nights || [])[0];
    const fx = ""; // filled later if needed
    const q = tours.query || {};
    const rows = [
      ["Откуда / куда", `${q.from || "Москва"} → ${q.to || "Таиланд"}`],
      ["Даты", q.month || "февраль 2027"],
      ["Длительность", (Array.isArray(q.nights) ? q.nights.join(", ") : (q.nights || "13–15")) + " ночей"],
      ["Состав", (q.adults || 2) + " взрослых"],
      ["Оператор", q.operator || "Библио-Глобус"]
    ];
    if (cheapest13) {
      rows.push([
        "Минимум за 13 ночей, за двоих",
        money(cheapest13.price_for_two_rub) +
          (off ? `, ${off.hotel_name || ""}, вылет ${cheapest13.departure_date}` : "")
      ]);
    }
    if (top) {
      rows.push(["Лидер топ-3 (13 ночей)", money(top.total_rub_for_two) + " — " + top.title]);
    }
    rows.push(["Тур только в Бангкок", "не найден"]);
    rows.push(["Прямые туры BG на Ко Лан", "нет"]);
    rows.push(["Самет и Чанг у BG", "только как комбинированные туры"]);
    const kv = rows
      .map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`)
      .join("");
    const src = cheapest13 ? sourcesFrom(cheapest13) : "";
    const bangkok = comparison.bg_bangkok_only_tour
      ? `<p class="muted tip">${esc(comparison.bg_bangkok_only_tour)}</p>`
      : "";
    const notes = (tours.notes || [])
      .slice(0, 3)
      .map((n) => `<li>${esc(n)}</li>`)
      .join("");
    return (
      kv +
      src +
      bangkok +
      `<p class="muted tip" style="margin-top:.7rem">Китайский Новый год в 2027 году — 6 февраля; это затрагивает вылет 02.02.2027.</p>` +
      (notes ? `<ul class="gap-list">${notes}</ul>` : "")
    );
  }

  function renderTours(tours) {
    const groups = groupPackages(tours.packages).sort((a, b) => {
      const pa = (a.byNights[13] || a.meta).price_for_two_rub || 1e12;
      const pb = (b.byNights[13] || b.meta).price_for_two_rub || 1e12;
      return pa - pb;
    });
    const form = tours.search_form_url
      ? `<p class="muted">Форма поиска оператора: <a href="${esc(tours.search_form_url)}" target="_blank" rel="noopener noreferrer">открыть на bgoperator.ru</a></p>`
      : "";
    const cards = groups
      .map((g) => {
        const p13 = g.byNights[13] || g.meta;
        const off = cheapest(p13);
        const inc = p13.included || {};
        const nightsRow = [13, 14, 15]
          .map((n) => {
            const pn = g.byNights[n];
            if (!pn) return `<div class="kv"><span>${n} ночей</span><b>—</b></div>`;
            return `<div class="kv"><span>${n} ночей, вылет ${esc(pn.departure_date)}</span><b>${esc(money(pn.price_for_two_rub))}</b></div>`;
          })
          .join("");
        const tags = [
          inc.flight ? "перелёт" : null,
          inc.airline || p13.airline,
          inc.baggage ? "багаж" : p13.baggage === false ? "без багажа" : null,
          inc.transfer ? "трансфер" : null,
          inc.insurance ? "страховка" : null,
          inc.visa_note,
          inc.meals
        ]
          .filter(Boolean)
          .map((t) => `<span class="tag">${esc(t)}</span>`)
          .join("");
        const split = comboSplit(off);
        const quota = off && off.quota != null ? String(off.quota) : "";
        const quotaNote =
          quota === "0"
            ? `<p class="muted tip">Квота у минимума: 0 (часто «по запросу», не гарантированный сток).</p>`
            : quota
              ? `<p class="muted tip">Квота у минимума: ${esc(quota)}.</p>`
              : "";
        const hotelLine = off
          ? `<p class="split">${esc(off.hotel_name || "")}${off.room ? " · " + esc(off.room) : ""}${off.dt ? " · заезд " + esc(off.dt) : ""}</p>`
          : "";
        const comboLine = split ? `<p class="split">Состав: ${split}</p>` : "";
        const next =
          p13.next_page
            ? `<p class="muted tip">В выдаче есть следующая страница; минимум взят с первой (совпал с сортировкой по цене).</p>`
            : "";
        const title = p13.route || p13.name_ru;
        return `<div class="rank-card">
          <p class="rank">${p13.combo ? "КОМБО" : "ТУР"} · id ${esc(p13.id_price)}</p>
          <h3>${esc(title)}</h3>
          ${hotelLine}${comboLine}
          <div class="tags">${tags}</div>
          ${nightsRow}
          ${quotaNote}${next}
          ${sourcesFrom(p13)}
        </div>`;
      })
      .join("");
    const flight = tours.flight_only || {};
    const flightBlock = `<div class="rank-card">
      <p class="rank">ТОЛЬКО ПЕРЕЛЁТ</p>
      <h3>Опция «только авиабилеты» на сайте BG есть, цены в этом проходе нет</h3>
      <p class="muted">${esc(flight.blocked || flight.price_rub_2adt || "Цена не получена.")}</p>
      ${flight.source ? sourceLine(flight.source) : ""}
    </div>`;
    return form + cards + flightBlock;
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
      <p class="muted tip">Даты ориентира: ${esc((hotels.dates && hotels.dates.checkin) || "2027-02-07")} — ${esc((hotels.dates && hotels.dates.checkout) || "2027-02-14")}, ${esc((hotels.dates && hotels.dates.adults) || 2)} взрослых, ${esc((hotels.dates && hotels.dates.nights) || 7)} ночей. «Prices starting from» — не финальный checkout. Расстояние до пляжа из выдачи однозначно не извлечено. Класс звёзд — как показал Google, ориентируемся на оценку отзывов.</p>`;
    const blocks = Object.keys(hotels.hotels || {})
      .map((key) => {
        const list = hotels.hotels[key] || [];
        const items = list
          .map((h) => {
            const rating =
              h.rating != null
                ? `оценка ${esc(h.rating)}${h.reviews != null ? " · " + esc(h.reviews) + " отзывов" : ""}`
                : "оценка не указана";
            const stars = h.star_class ? ` · ${esc(h.star_class)}` : "";
            const name = h.link
              ? `<a class="hotel-link" href="${esc(h.link)}" target="_blank" rel="noopener noreferrer">${esc(h.name)}</a>`
              : esc(h.name);
            return `<div class="hotel static">
              <div>
                <p>${name}${stars}</p>
                <p class="muted">${rating}</p>
                ${sourcesFrom(h)}
              </div>
              <div class="price">${esc(hotelPrice(h))}</div>
            </div>`;
          })
          .join("");
        return `<div class="wx-item" style="margin-top:1rem"><h3>${esc(DEST_LABEL[key] || key)}</h3>${items}</div>`;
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
      .map((p) => {
        return `<div class="hotel static">
          <div>
            <p><b>${esc(p.place)}</b></p>
            <p class="muted">средняя ${esc(p.mean_c)} °C · мин/макс дня ${esc(p.avg_min_c)}–${esc(p.avg_max_c)} · осадки ${esc(p.precip_sum_mm)} мм, ${esc(p.days_ge_1mm)} дней ≥1 мм</p>
            ${sourceLine(p.source)}
          </div>
        </div>`;
      })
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

  function renderHistory(hist) {
    const fx = hist.currency_rates || {};
    const entries = hist.entries || [];
    const tours = entries.filter((e) => e.type === "bg_tour_price_for_two");
    const list = tours
      .map((e) => {
        const nights = e.nights != null ? e.nights + " н." : "";
        const label = [e.package || e.route, e.cheapest_hotel, e.departure_date, nights].filter(Boolean).join(" · ");
        const two = e.price_for_two_rub != null ? money(e.price_for_two_rub) : (e.price_for_two_implied_rub != null ? money(e.price_for_two_implied_rub) : "—");
        return `<div class="kv"><span>${esc(label)}</span><b>${esc(two)}</b></div>` + (e.source ? sourceLine(e.source) : "");
      })
      .join("");
    return `<p class="muted">Это первая съёмка ${esc(hist.checked_at || "2026-11-30")}. Линия динамики появится со второй точки. Ниже — цены пакетов за двоих на 13–15 ночей из детальной выдачи BG (не minprice каталога: тот считается по коротким длительностям).</p>
      <div class="kv"><span>USD / EUR / THB (ЦБ, дата курса ${esc(fx.cbr_date || "—")})</span><b>${esc(fx.usd_rub)} / ${esc(fx.eur_rub)} / ${esc(fx.thb_rub)}</b></div>
      ${sourceLine(fx.source)}
      ${list || "<p class=\"muted\">Точек bg_tour_price_for_two в price_history.json пока нет.</p>"}`;
  }

  function renderCompare(cmp) {
    const full = cmp.bg_full_resort_tours_exist || {};
    const rows = Object.entries(full)
      .map(([k, v]) => {
        const val = typeof v === "string" ? v : JSON.stringify(v);
        return `<div class="kv"><span>${esc(DEST_LABEL[k] || k)}</span><b>${esc(val)}</b></div>`;
      })
      .join("");
    const sketch = cmp.diy_sketch_not_a_total || {};
    return `<p class="muted">${esc(cmp.diy_note || "")}</p>
      <div class="kv"><span>Тур BG только в Бангкок</span><b>${esc(cmp.bg_bangkok_only_tour || "не найден")}</b></div>
      ${rows}
      <h3 style="margin-top:1rem">Набросок «свои отели», без перелёта — это не итог поездки</h3>
      <p class="muted">${esc(sketch.independent_samet_13n_hotel_only_example || "")}</p>
      <p class="muted">${esc(sketch.independent_chang_13n_hotel_only_example || "")}</p>
      <p class="muted">${esc(sketch.vs_packages || "")}</p>
      ${sourceLine(null)}`;
  }

  function renderTop3(cmp) {
    const items = cmp.top3_by_total_for_two_13_nights || [];
    const cards = items
      .map((t) => {
        const pros = (t.pros || []).map((x) => `<li>${esc(x)}</li>`).join("");
        const cons = (t.cons || []).map((x) => `<li>${esc(x)}</li>`).join("");
        return `<div class="rank-card">
          <p class="rank">#${esc(t.rank)}</p>
          <h3>${esc(t.title)}</h3>
          <p class="price">${esc(money(t.total_rub_for_two))} за двоих${t.per_person_rub != null ? " · " + esc(money(t.per_person_rub)) + " / чел." : ""}</p>
          ${t.includes ? `<p class="split">${esc(t.includes)}</p>` : ""}
          ${t.arrival_hotel_start ? `<p class="muted">Заезд / старт отеля: ${esc(t.arrival_hotel_start)}</p>` : ""}
          <div class="proscons">
            <div><p><b>Плюсы</b></p><ul>${pros || "<li>—</li>"}</ul></div>
            <div><p><b>Минусы</b></p><ul>${cons || "<li>—</li>"}</ul></div>
          </div>
          ${sourcesFrom(t)}
        </div>`;
      })
      .join("");
    const ru = cmp.runner_up_samet_combo;
    const runner = ru
      ? `<div class="rank-card">
          <p class="rank">РЯДОМ, НЕ В ТОП-3</p>
          <h3>${esc(ru.title)}</h3>
          <p class="price">${esc(money(ru.total_rub_for_two))} за двоих</p>
          ${ru.hotels ? `<p class="split">${esc(typeof ru.hotels === "string" ? ru.hotels : JSON.stringify(ru.hotels))}</p>` : ""}
          ${ru.note ? `<p class="muted">${esc(ru.note)}</p>` : ""}
          ${sourcesFrom(ru)}
        </div>`
      : "";
    return cards + runner;
  }

  function renderGaps(tours, hotels, comparison) {
    const items = [];
    if (tours.flight_only) {
      items.push(
        "«Только перелёт» на bgoperator.ru есть (форма action=biletnew), но API /site?action=biletjsonday с curl ответил ошибкой «Wrong request detected». Цену авиабилетов BG не получили."
      );
    }
    items.push("Отдельного тура BG «только Бангкок» нет; Бангкок продаётся в комбо.");
    items.push("Прямых туров BG на Ко Лан нет. Самет и Чанг — только комбинированные пакеты.");
    if (hotels.hotelsearch_tool) items.push("HotelSearch / cursor.concierge в этой сессии недоступен: " + hotels.hotelsearch_tool);
    if (hotels.booking_com) items.push("Booking.com: " + hotels.booking_com);
    if (hotels.agoda) items.push("Agoda: " + hotels.agoda);
    items.push("Расстояние до пляжа из выдачи Google Hotel Search однозначно не извлечено.");
    items.push("Выдача BG по f7=N ограничена первой страницей (у части пакетов next_page=true). Минимум совпал с сортировкой по цене, но это формально страница 1.");
    if (comparison.diy_note) items.push(comparison.diy_note);
    const lis = items.map((t) => `<li>${esc(t)}</li>`).join("");
    const ticketSrc = tours.tickets_form_url ? sourceLine(tours.tickets_form_url) : "";
    return `<ul class="gap-list">${lis}</ul>${ticketSrc}`;
  }

  function showError(msg) {
    ["summary-body", "tours-body", "transport-body", "hotels-body", "weather-body", "history-body", "compare-body", "top3-body", "gaps-body"].forEach((id) => {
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
      set("transport-body", renderTransport(transport));
      set("hotels-body", renderHotels(hotels));
      set("weather-body", renderWeather(weather));
      set("history-body", renderHistory(history));
      set("compare-body", renderCompare(comparison));
      set("top3-body", renderTop3(comparison));
      set("gaps-body", renderGaps(tours, hotels, comparison));
    } catch (err) {
      showError("Не удалось загрузить JSON раздела: " + (err && err.message ? err.message : err));
    }
  }

  boot();
})();
