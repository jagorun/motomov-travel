/* travel.motomov.ru — страницы читают data/thailand/*.json. Цифры не выдумываем. */
(function () {
  "use strict";
  const DATA = "/data/thailand/";
  const CHECK = "проверка 30.11.2026";
  const CHART_COLORS = ["#2c6b3c", "#b8860b", "#3d6b8a", "#8a3d5c", "#5c645c", "#4a8a3d", "#8a5a2b", "#2f5d8a"];
  const DEST = { ko_samet: "Ко Самет", ko_chang: "Ко Чанг", pattaya: "Паттайя", ko_larn: "Ко Лан" };
  const PLACE_KEY = { pattaya: "pattaya", "ko-larn": "ko_larn", "ko-samet": "ko_samet", "ko-chang": "ko_chang" };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function money(n) {
    if (n == null || n === "" || Number.isNaN(Number(n))) return "—";
    return Number(n).toLocaleString("ru-RU") + " ₽";
  }
  function sourceLine(url, extra) {
    if (!url && !extra) return "";
    const link = url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>` : "";
    return `<p class="source">Источник: ${[link, extra, CHECK].filter(Boolean).join(" · ")}</p>`;
  }
  function sourcesFrom(obj) {
    if (!obj) return "";
    const urls = [obj.source, obj.source_2, obj.faq, obj.url].filter(Boolean);
    const unique = [];
    urls.forEach((u) => { if (unique.indexOf(u) === -1) unique.push(u); });
    return unique.map((u, i) => sourceLine(u, i ? "доп. ссылка" : "")).join("");
  }
  async function getJson(name) {
    const res = await fetch(DATA + name, { cache: "no-cache" });
    if (!res.ok) throw new Error(name + " → " + res.status);
    return res.json();
  }
  function set(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }
  function bagPackages(list) {
    return (list || []).filter((p) => p.baggage !== false);
  }

  /* close «Ещё» when clicking outside */
  document.addEventListener("click", (e) => {
    document.querySelectorAll("details.nav-more[open]").forEach((d) => {
      if (!d.contains(e.target)) d.removeAttribute("open");
    });
  });

  async function renderHome() {
    const [cmp, sc] = await Promise.all([getJson("comparison.json"), getJson("scenarios.json")]);
    const exact = cmp.if_depart_exactly_06_02_15_nights || {};
    const top = (cmp.top3_15_or_16_nights_in_window || [])[0] || {};
    const rec = (sc.items || []).find((x) => x.id === sc.recommended_id) || (sc.items || [])[0];
    set("home-price", `
      <a class="card" href="/tour">
        <p class="rank">ВЫЛЕТ 06.02 · 15 НОЧЕЙ · ОБРАТНО 22.02</p>
        <h3>${esc(exact.title || "Паттайя, пакет BG")}</h3>
        <p class="price">${esc(money(exact.total_rub_for_two))}</p>
        <p>${esc(exact.includes || "")}</p>
        <p class="meta">За двоих, с багажом. ${esc(exact.note || "")}</p>
      </a>
      <a class="card" href="/tour">
        <p class="rank">ЛИДЕР 15/16 НОЧЕЙ В ОКНЕ 21/22</p>
        <h3>${esc(top.title || "")}</h3>
        <p class="price">${esc(money(top.total_rub_for_two))}</p>
        <p>${esc(top.includes || "")}</p>
        <p class="meta">Дешевле, если готовы вылететь 05.02. Подробности на странице тура.</p>
      </a>`);
    if (rec) {
      /* plan cards already static; leave them */
    }
  }

  function tourCard(p, badge) {
    const ch = p.cheapest || {};
    return `<article class="card">
      ${badge ? `<p class="rank">${esc(badge)}</p>` : ""}
      <h3>${esc(p.route || p.name_ru)}</h3>
      <p class="price">${esc(money(p.price_for_two_rub))}</p>
      <p>Вылет ${esc(p.departure_date)}, ${esc(p.nights)} ночей, прилёт в Москву ${esc(p.moscow_back || "—")}</p>
      <p class="muted">${esc(ch.split || ch.hotel_name || "")}${ch.room ? " · " + esc(ch.room) : ""} · квота ${esc(ch.quota != null ? ch.quota : "—")}</p>
      ${sourcesFrom(p)}
    </article>`;
  }

  async function renderTour() {
    const [tours, cmp] = await Promise.all([getJson("tours.json"), getJson("comparison.json")]);
    const packs = bagPackages(tours.packages);
    const p0602 = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && p.id_price === "121129438237");
    const p0502 = packs.find((p) => p.departure_date === "05.02.2027" && p.nights === 15 && p.id_price === "121129438237");
    const samet = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && p.id_price === "121118355625");
    const chang = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && p.id_price === "121118103587");
    const cheap = packs.filter((p) => p.in_window_21_22).sort((a, b) => a.price_for_two_rub - b.price_for_two_rub)[0];
    const cards = [
      p0602 && tourCard(p0602, "ДЛЯ ВЫЛЕТА ИМЕННО 06.02"),
      p0502 && tourCard(p0502, "ДЕШЕВЛЕ, ВЫЛЕТ 05.02, ОБРАТНО 21.02"),
      chang && tourCard(chang, "КОМБО С КО ЧАНГОМ"),
      samet && tourCard(samet, "КОМБО С КО САМЕТОМ")
    ].filter(Boolean).join("");
    const extra = cheap ? `<p class="muted tip">Самый дешёвый пакет с багажом в окне 21/22 — ${esc(cheap.name_ru)}, вылет ${esc(cheap.departure_date)}, ${esc(cheap.nights)} ночей, ${esc(money(cheap.price_for_two_rub))}. Это уже не 15–16 ночей.</p>` : "";
    set("tour-best", `<div class="grid two">${cards}</div>${extra}`);

    const groups = [];
    const map = new Map();
    packs.forEach((p) => {
      if (!map.has(p.id_price)) {
        const g = { id: p.id_price, name: p.route || p.name_ru, items: [] };
        map.set(p.id_price, g);
        groups.push(g);
      }
      map.get(p.id_price).items.push(p);
    });
    const tables = groups.map((g) => {
      const rows = g.items.sort((a, b) => (a.departure_date + a.nights).localeCompare(b.departure_date + String(b.nights))).map((p) => {
        const cls = (p.departure_date === "06.02.2027" && p.nights === 15) ? "preferred" : (p.in_window_21_22 ? "in-window" : "");
        const badge = p.in_window_21_22 ? `<span class="badge-ok">окно 21/22</span>` : `<span class="badge-no">вне окна</span>`;
        const hotel = (p.cheapest && (p.cheapest.split || p.cheapest.hotel_name)) || "—";
        return `<tr class="${cls}"><td>${esc(p.departure_date)}</td><td class="num">${esc(p.nights)}</td><td class="num">${esc(money(p.price_for_two_rub))}</td><td>${esc(p.moscow_back || "—")} ${badge}</td><td>${esc(hotel)}</td></tr>`;
      }).join("");
      return `<div class="card" style="margin-top:1rem"><h3>${esc(g.name)}</h3>
        <table class="price-table"><thead><tr><th>Вылет</th><th class="num">Ночей</th><th class="num">За двоих</th><th>Прилёт в Москву</th><th>Минимум</th></tr></thead><tbody>${rows}</tbody></table>
        ${g.items[0] ? sourcesFrom(g.items[0]) : ""}</div>`;
    }).join("");
    set("tour-grid", tables);
  }

  async function renderRoute() {
    const sc = await getJson("scenarios.json");
    const html = (sc.items || []).map((s) => {
      const days = (s.nights_plan || []).map((d) => `<div class="day-row"><div class="when">${esc(d.dates)}</div><div>${esc(d.where)}</div></div>`).join("");
      const price = s.tour
        ? `<p class="price">${esc(money(s.tour.price_for_two_rub))}</p><p class="muted">${esc(s.tour.label || "")}</p>`
        : (s.tour_options || []).map((t) => `<p><b>${esc(money(t.price_for_two_rub))}</b> — ${esc(t.label)}</p>`).join("");
      const total = s.total_known_rub != null
        ? `<p>Посчитанный итог (тур + известные доплаты): <b>${esc(money(s.total_known_rub))}</b></p>`
        : (s.total_known_rub_samet != null
          ? `<p>Итог с комбо Самет: <b>${esc(money(s.total_known_rub_samet))}</b>. С комбо Чанг: <b>${esc(money(s.total_known_rub_chang))}</b>.</p>`
          : "");
      const cls = s.id === sc.recommended_id ? "card" : "card";
      return `<section class="${cls}" style="margin-top:1rem">
        <p class="rank">${esc(s.badge || "")}</p>
        <h2>${esc(s.title)}</h2>
        <p>${esc(s.why)}</p>
        ${price}
        <div style="margin-top:.7rem">${days}</div>
        ${total}
        ${s.risks ? `<p class="muted tip">${esc(s.risks)}</p>` : ""}
        <p class="meta"><a href="/budget">Разбор бюджета</a> · <a href="/conditions">условия, если уезжаете из отеля тура</a></p>
      </section>`;
    }).join("");
    set("route-body", html);
  }

  function hotelPrice(h) {
    if (h.price_per_night_rub != null) return money(h.price_per_night_rub) + " / ночь";
    if (h.price_per_night_rub_converted != null) {
      const eur = h.price_per_night_eur != null ? ` (€${h.price_per_night_eur})` : "";
      return "≈ " + money(h.price_per_night_rub_converted) + " / ночь" + eur;
    }
    return "цену не сняли";
  }

  function placeIntro(key) {
    const texts = {
      pattaya: {
        how: "Трансфер из Суварнабхуми обычно входит в тур BG. Самостоятельно: автобус/ван Roong Reuang с аэропорта (цены на странице трансферов) или такси. Ко Лан — с пирса Bali Hai, около 45 минут.",
        beaches: "Пляж и набережная длинные; для спокойного дня чаще едут на Ко Лан, а не остаются на городском пляже. Отдельные «лучшие пляжи Паттайи» в этом проходе отдельным источником не собирали."
      },
      ko_larn: {
        how: "Паром с пирса Bali Hai (Паттайя) около 40 ฿ с человека в одну сторону, порядка 45 минут. Это дневная поездка: утром туда, вечером обратно в отель тура.",
        beaches: "На острове несколько пляжей (Tawaen и другие бухты). Точные «лучшие» в этом проходе отдельным рейтингом не фиксировали — смотрите актуальные описания на месте и в свежих отзывах."
      },
      ko_samet: {
        how: "Из Паттайи прямого парома нет: сначала около часа до пирса Ban Phe, затем паром до Na Dan (около 40 минут, 50–70 ฿). Из Бангкока — автобус+катамаран Boonsiri или другие рейсы, см. трансферы.",
        beaches: "Остров в нацпарке: у взрослых иностранцев сбор 200 ฿ наличными после высадки. Бухт много; конкретной «обязательной» в этом проходе не назначали."
      },
      ko_chang: {
        how: "Из Бангкока — автобус/ван до пирса и паром (Boonsiri, SWB и др., см. трансферы). От Самета прямого парома нет: сначала на материк в Ban Phe, дальше вдоль побережья до пирса Ко Чанга.",
        beaches: "Западное побережье — основная курортная полоса. Отдельный рейтинг пляжей в этой съёмке не делали."
      }
    };
    return texts[key] || { how: "", beaches: "" };
  }

  async function renderPlace() {
    const raw = (document.querySelector("#place-body") && document.querySelector("#place-body").dataset.place) || document.body.dataset.page;
    const key = PLACE_KEY[raw] || raw;
    const [hotels, transport, weather, booking] = await Promise.all([
      getJson("hotels.json"), getJson("transport.json"), getJson("weather.json"), getJson("booking.json")
    ]);
    const intro = placeIntro(key);
    const list = ((hotels.hotels || {})[key] || []);
    const hotelHtml = list.map((h) => {
      const name = h.link
        ? `<a href="${esc(h.link)}" target="_blank" rel="noopener noreferrer">${esc(h.name)}</a>`
        : esc(h.name);
      return `<div class="hotel"><div><p>${name}</p><p class="muted">${esc(h.price_per_night_note || "Ориентир Google Hotel Search, 07–22.02.2027, 2 взрослых.")}</p>${sourcesFrom(h)}</div><div class="price">${esc(hotelPrice(h))}</div></div>`;
    }).join("") || "<p class=\"muted\">Отдельный список отелей для этого места в съёмке не собрался.</p>";

    // routes mentioning this place
    const routes = (transport.routes || []).filter((r) => {
      const blob = (r.from + r.to).toLowerCase();
      const map = { pattaya: "pattaya|паттай", ko_larn: "larn|лан", ko_samet: "samet|самет", ko_chang: "chang|чанг" };
      return new RegExp(map[key] || key, "i").test(blob);
    });
    const trHtml = routes.map((r) => {
      const opts = (r.options || []).slice(0, 3).map((o) => {
        const price = o.price_thb_adult != null
          ? `${esc(o.price_thb_adult)} ฿`
          : (o.price_note || o.price_thb_car_min != null
            ? esc(o.price_note || (`${o.price_thb_car_min}–${o.price_thb_car_max} ฿ за машину`))
            : "");
        return `<p><b>${esc(o.mode)}</b> — ${esc(o.duration || "")}. ${esc(price)} ${o.buy ? "Купить: " + esc(o.buy) : ""}</p>${sourcesFrom(o)}`;
      }).join("");
      return `<div class="wx-item" style="margin-top:.7rem"><h3>${esc(r.from)} → ${esc(r.to)}</h3>${opts}</div>`;
    }).join("");

    const wx = (weather.open_meteo_february_2026 || []).find((p) => {
      const n = (p.place || "").toLowerCase();
      return (key === "pattaya" && n.includes("pattaya")) ||
        (key === "ko_samet" && (n.includes("samet") || n.includes("самет"))) ||
        (key === "ko_chang" && n.includes("chang")) ||
        (key === "ko_larn" && (n.includes("larn") || n.includes("лан")));
    });
    const sea = (weather.sea_temperature_10y || {})[key];

    const bookLinks = (booking.sites || []).map((s) => `<a class="ghost-btn" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>`).join(" ");

    set("place-body", `
      <section class="card"><h2>Как добраться</h2><p>${esc(intro.how)}</p><p class="meta"><a href="/transfers">Все переезды одним списком</a></p>${trHtml}</section>
      <section class="card" style="margin-top:1rem"><h2>Отели и где бронировать</h2>
        <p>Ориентиры «цены от» на 7–22 февраля 2027, 2 взрослых, Google Hotel Search. Перед оплатой сверьте тот же отель на площадке, которая принимает вашу карту.</p>
        <div style="margin:.6rem 0">${bookLinks}</div>
        ${hotelHtml}
        ${sourcesFrom({ source: hotels.source_used ? null : null })}
        <p class="source">${esc(hotels.source_used || "")} ${CHECK}</p>
        <p class="meta">${esc(booking.deposit_note || "")}</p>
      </section>
      <section class="card" style="margin-top:1rem"><h2>Пляжи и погода</h2>
        <p>${esc(intro.beaches)}</p>
        ${sea && typeof sea === "object" ? `<p>Море в феврале, 10-летняя витрина: ${esc(sea.avg_c)} °C.</p>${sourceLine(sea.source)}` : (typeof sea === "string" ? `<p>${esc(sea)}</p>` : "")}
        ${wx ? `<p>Архив Open-Meteo, февраль 2026 (не прогноз на 2027): средняя ${esc(wx.mean_c)} °C, осадки ${esc(wx.precip_sum_mm)} мм.</p>${sourceLine(wx.source)}` : ""}
        <p class="meta"><a href="/route">Вернуться к сценариям маршрута</a></p>
      </section>`);
  }

  async function renderTransfers() {
    const tr = await getJson("transport.json");
    const html = (tr.routes || []).map((r) => {
      const opts = (r.options || []).map((o) => {
        let price = "";
        if (o.price_thb_adult != null) price = `${esc(o.price_thb_adult)} ฿ ≈ ${esc(money(o.price_rub_adult_converted))} / взр.`;
        else if (o.price_note) price = esc(o.price_note);
        else if (o.price_thb_private_sedan) price = `${esc(o.price_thb_private_sedan)} ฿ за седан ≈ ${esc(money(o.price_rub_private_sedan))}`;
        return `<div class="hotel">
          <div>
            <p><b>${esc(o.mode)}</b></p>
            <p class="muted">${esc(o.duration || "")}</p>
            ${o.buy ? `<p>Где купить: ${esc(o.buy)}</p>` : ""}
            ${o.pickup ? `<p class="muted">Посадка: ${esc(o.pickup)}</p>` : ""}
            ${o.includes ? `<p class="muted">${esc(o.includes)}</p>` : ""}
            ${sourcesFrom(o)}
          </div>
          <div class="price" style="font-size:1rem">${price}</div>
        </div>`;
      }).join("");
      return `<section class="card" style="margin-top:1rem"><h2>${esc(r.from)} → ${esc(r.to)}</h2>${opts}</section>`;
    }).join("");
    const fx = tr.fx || {};
    set("transfers-body", `<p class="muted">Курс для пересчёта: 1 THB = ${esc(fx.thb_rub)} ₽ (ЦБ, дата курса ${esc(fx.cbr_date || "—")}).</p>${sourceLine(fx.source)}${html}`);
  }

  async function renderBudget() {
    const sc = await getJson("scenarios.json");
    const html = (sc.items || []).map((s) => {
      const extras = (s.extras || []).map((e) => {
        const val = e.rub != null ? money(e.rub) : "—";
        return `<div class="kv"><span>${esc(e.name)}</span><b>${esc(val)}</b></div>` + (e.source ? sourceLine(e.source) : "");
      }).join("");
      const tourLine = s.tour
        ? `<div class="kv"><span>${esc(s.tour.label)}</span><b>${esc(money(s.tour.price_for_two_rub))}</b></div>`
        : (s.tour_options || []).map((t) => `<div class="kv"><span>${esc(t.label)}</span><b>${esc(money(t.price_for_two_rub))}</b></div>`).join("");
      const total = s.total_known_rub != null
        ? `<p class="price" style="margin-top:.7rem">${esc(money(s.total_known_rub))}</p>`
        : `<p style="margin-top:.7rem">Самет-комбо + паром на Лан: <b>${esc(money(s.total_known_rub_samet))}</b><br>Чанг-комбо + паром на Лан: <b>${esc(money(s.total_known_rub_chang))}</b></p>`;
      return `<section class="card" style="margin-top:1rem">
        <p class="rank">${esc(s.badge || "")}</p>
        <h2>${esc(s.title)}</h2>
        ${tourLine}${extras}
        ${total}
        <p class="muted tip">${esc(s.not_included || "")}</p>
      </section>`;
    }).join("");
    const fx = sc.fx || {};
    set("budget-body", `<p class="muted">${esc(sc.trip_window || "")}</p>${sourceLine(fx.source)}${html}`);
  }

  async function renderConditions() {
    const [c, entry, booking, practice] = await Promise.all([
      getJson("conditions.json"), getJson("entry.json"), getJson("booking.json"), getJson("practice.json")
    ]);
    const pay = (c.payment.prepayment || []).map((r) => `<div class="kv"><span>${esc(r.days_before)}</span><b>${esc(r.share)}</b></div>`).join("");
    const can = (c.cancellation.table || []).map((r) => `<div class="kv"><span>${esc(r.days_before)}</span><b>${esc(r.cost)}</b></div>`).join("");
    const sites = (booking.sites || []).map((s) => `<div class="card"><h3><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a></h3><p>${esc(s.pay)}</p>${sourcesFrom(s)}</div>`).join("");
    set("conditions-body", `
      <section class="card">
        <h2>Можно ли не жить в отеле тура</h2>
        <p>${esc(c.can_skip_hotel.short)}</p>
        <p>${esc(c.can_skip_hotel.detail)}</p>
        <p>${esc(c.can_skip_hotel.press_2023.text)}</p>
        ${sourcesFrom(c.can_skip_hotel.press_2023)}
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Короткий тур или «только перелёт»</h2>
        <p>${esc(c.short_stay_or_flights.short)}</p>
        <p>${esc(c.short_stay_or_flights.detail)}</p>
        ${c.short_stay_or_flights.tickets_form ? sourceLine(c.short_stay_or_flights.tickets_form) : ""}
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Оплата</h2>
        <p>${esc(c.payment.fx_fixed)}</p>
        ${pay}
        <ul class="article">${(c.payment.notes || []).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
        ${sourcesFrom(c.payment)}
        <p class="muted tip">${esc(c.rules_note)}</p>
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Аннуляция</h2>
        ${can}
        <p class="muted tip">${esc(c.cancellation.note)}</p>
        ${sourcesFrom(c.cancellation)}
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Документы</h2>
        <p>${esc(c.documents.to_book)}</p>
        <p>${esc(c.documents.to_travel)}</p>
        ${sourcesFrom(c.documents)}
      </section>
      <section class="card" style="margin-top:1rem" id="vyezd">
        <h2>Въезд: безвиз и TDAC</h2>
        <p>${esc(entry.visa.for_russian_ordinary_passport)}</p>
        ${sourcesFrom(entry.visa)}
        <p>${esc(entry.tdac.what)} ${esc(entry.tdac.when)}</p>
        <p>Подать: <a href="${esc(entry.tdac.url)}" target="_blank" rel="noopener noreferrer">${esc(entry.tdac.url)}</a>. ${esc(entry.tdac.need)} ${esc(entry.tdac.note)}</p>
        ${sourceLine(entry.tdac.faq)}
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Где бронировать отели из России</h2>
        <p>${esc(booking.note)}</p>
        <div class="grid two" style="margin-top:.7rem">${sites}</div>
        <p class="muted tip">${esc(booking.deposit_note)}</p>
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Связь и деньги</h2>
        <p>AIS Lucky Tourist SIM, 15 дней: ${esc(practice.sim.price_thb)} ฿ ≈ ${esc(money(practice.sim.price_rub_converted))} (официальная страница; 30 дней — 1 199 ฿). ${esc(practice.sim.note)}</p>
        ${sourcesFrom(practice.sim)}
        <p>${esc(practice.money.note)}</p>
        ${sourceLine(practice.money.park_fee_source, "обновлено " + (practice.money.park_fee_updated || ""))}
      </section>`);
  }

  function formatAt(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("ru-RU", { timeZone: "Europe/Moscow", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " Europe/Moscow";
  }

  function renderChart(series) {
    const width = 760, height = 280, padL = 64, padR = 16, padT = 16, padB = 48;
    const allPoints = [];
    series.forEach((s, i) => {
      (s.points || []).forEach((p) => {
        if (p.at && p.price_for_two_rub != null) allPoints.push({ t: new Date(p.at).getTime(), y: p.price_for_two_rub, i });
      });
    });
    if (!allPoints.length) return `<p class="muted tip">Нет точек для графика.</p>`;
    const times = allPoints.map((p) => p.t);
    const ys = allPoints.map((p) => p.y);
    let tMin = Math.min.apply(null, times), tMax = Math.max.apply(null, times);
    if (tMin === tMax) { tMin -= 86400000; tMax += 86400000; }
    const yMin0 = Math.min.apply(null, ys), yMax0 = Math.max.apply(null, ys);
    const pad = Math.max(2000, Math.round((yMax0 - yMin0) * 0.12) || 2000);
    const yMin = Math.max(0, yMin0 - pad), yMax = yMax0 + pad;
    const xOf = (t) => padL + ((t - tMin) / (tMax - tMin)) * (width - padL - padR);
    const yOf = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * (height - padT - padB);
    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const val = yMin + (yMax - yMin) * (i / 4);
      const y = yOf(val);
      grid += `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="rgba(44,107,60,.15)" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#5c645c">${esc(Math.round(val).toLocaleString("ru-RU"))}</text>`;
    }
    const lines = series.map((s, i) => {
      const pts = (s.points || []).filter((p) => p.at && p.price_for_two_rub != null);
      if (!pts.length) return "";
      const color = CHART_COLORS[i % CHART_COLORS.length];
      const d = pts.map((p, idx) => `${idx ? "L" : "M"}${xOf(new Date(p.at).getTime()).toFixed(1)} ${yOf(p.price_for_two_rub).toFixed(1)}`).join(" ");
      const dots = pts.map((p) => `<circle cx="${xOf(new Date(p.at).getTime()).toFixed(1)}" cy="${yOf(p.price_for_two_rub).toFixed(1)}" r="4" fill="${color}"><title>${esc(s.label)}: ${esc(money(p.price_for_two_rub))}</title></circle>`).join("");
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" />${dots}`;
    }).join("");
    const legend = series.map((s, i) => `<span><i style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></i>${esc(s.label)}</span>`).join("");
    const onePoint = allPoints.length <= series.filter((s) => (s.points || []).length).length;
    return `<div class="chart-wrap"><svg viewBox="0 0 ${width} ${height}" width="100%" height="280" role="img" aria-label="Динамика цен">${grid}${lines}</svg>
      <div class="chart-legend">${legend}</div>
      ${onePoint ? `<p class="muted tip">Пока по каждой серии одна съёмка — линия появится со второй точки.</p>` : ""}</div>`;
  }

  async function renderStats() {
    const hist = await getJson("price_history.json");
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
      return `<tr><td>${esc(s.label)} ${badge}</td><td class="num">${esc(money(s.last_price_for_two_rub))}</td><td class="num">${esc(delta)}</td><td>${esc(formatAt(s.last_checked_at))}</td><td class="num">${esc(pts.length)}</td></tr>`;
    }).join("");
    set("stats-body", `<p class="muted">${esc(hist.note || "")}</p>
      <p class="muted tip">Обновление из корня репозитория: <code>python3 scripts/check_prices.py</code></p>
      <div class="kv"><span>USD / EUR / THB (ЦБ, дата курса ${esc(fx.cbr_date || "—")})</span><b>${esc(fx.usd_rub)} / ${esc(fx.eur_rub)} / ${esc(fx.thb_rub)}</b></div>
      ${sourceLine(fx.source)}
      <table class="price-table"><caption>Ключевые варианты, за двоих</caption>
        <thead><tr><th>Вариант</th><th class="num">Цена</th><th class="num">Δ</th><th>Проверено</th><th class="num">Точек</th></tr></thead>
        <tbody>${tableRows}</tbody></table>
      ${renderChart(series)}`);
  }

  const page = document.body && document.body.dataset.page;
  const run = {
    home: renderHome,
    tour: renderTour,
    route: renderRoute,
    place: renderPlace,
    pattaya: renderPlace,
    "ko-larn": renderPlace,
    "ko-samet": renderPlace,
    "ko-chang": renderPlace,
    transfers: renderTransfers,
    budget: renderBudget,
    conditions: renderConditions,
    stats: renderStats
  }[page];
  if (run) {
    run().catch((err) => {
      const root = document.querySelector("[id$='-body'], #home-price, #tour-best, #tour-grid");
      const msg = `<p class="empty">Не удалось загрузить данные: ${esc(err && err.message ? err.message : err)}</p>`;
      if (root) root.innerHTML = msg;
    });
  }
})();
