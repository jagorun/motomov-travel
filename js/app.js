/* travel.motomov.ru — страницы читают data/thailand/*.json. Цифры не выдумываем. */
(function () {
  "use strict";
  const DATA = "/data/thailand/";
  const CHECK = "проверка 30.11.2026";
  const CHART_COLORS = ["#2c6b3c", "#b8860b", "#3d6b8a", "#8a3d5c", "#5c645c", "#4a8a3d", "#8a5a2b", "#2f5d8a"];
  const DEST = { ko_samet: "Ко Самет", ko_chang: "Ко Чанг", pattaya: "Паттайя", ko_larn: "Ко Лан", bangkok: "Бангкок" };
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

  const PLACE_RU = {
    pattaya: "Паттайя / Джомтьен",
    ko_larn: "Ко Лан",
    ko_samet: "Ко Самет",
    ko_chang: "Ко Чанг",
    bangkok: "Бангкок"
  };
  const PLACE_PIERS = {
    pattaya: ["bali_hai_pier"],
    ko_larn: ["bali_hai_pier", "na_ban_pier", "tawaen_pier"],
    ko_samet: ["ban_phe_pier", "nuan_thip_ban_phe", "na_dan_pier", "nuanthip_wongduan"],
    ko_chang: ["ao_thammachat_pier", "ao_sapparot_pier", "centrepoint_pier"],
    bangkok: ["suvarnabhumi", "ekkamai_bus"]
  };
  function hotelSlug(id) { return String(id || "").replace(/_/g, "-"); }
  function hotelHref(id) { return "/hotels/" + hotelSlug(id); }
  function placeTitle(dest, area) {
    const base = PLACE_RU[dest] || dest || "";
    if (area && dest === "pattaya") return area === "Джомтьен" ? "Паттайя / Джомтьен" : ("Паттайя" + (area ? " · " + area : ""));
    return area ? base + " · " + area : base;
  }
  function beachWords(d) {
    if (!d || d.meters == null) return { short: "до пляжа: нет данных", detail: "" };
    const m = d.meters;
    let short;
    if (m <= 50) short = "у пляжа";
    else if (m <= 200) short = "близко к пляжу";
    else if (m <= 700) short = "до пляжа пешком";
    else if (m <= 1500) short = "до пляжа дальше пешком";
    else short = "до пляжа далеко";
    return { short: short + " (" + (d.label || (m + " м")) + ")", detail: d.method ? d.method : "" };
  }
  function mealsFromRoom(room) {
    const u = String(room || "").toUpperCase();
    if (!u) return "питание: нет данных";
    if (/\bAO\b/.test(u) || /\bRO\b/.test(u)) return "без питания (AO)";
    if (/\bBB\b/.test(u)) return "завтраки (BB)";
    if (/\bHB\b/.test(u)) return "полупансион (HB)";
    if (/\bFB\b/.test(u)) return "полный пансион (FB)";
    if (/\bAI\b/.test(u) || /ALL\s*INCLUSIVE/.test(u)) return "всё включено (AI)";
    return "питание: как в тарифе «" + room + "»";
  }
  function findTourSeries(hist, pack) {
    const list = (hist && hist.series) || [];
    if (!pack) return null;
    return list.find((s) => String(s.id_price) === String(pack.id_price) && s.departure_date === pack.departure_date && Number(s.nights) === Number(pack.nights)) || null;
  }
  function findHotelSeries(hist, hotelId) {
    const list = (hist && hist.series) || [];
    return list.find((s) => s.hotel_id === hotelId || s.id === hotelId) || null;
  }
  function sparkAndDelta(points, key) {
    const C = window.TravelCharts;
    if (!C) return "";
    const delta = C.priceDelta(points, key);
    return `<div class="spark-row">${C.sparkline(points, key)}<span class="${delta.cls}">${esc(delta.text)}</span></div>`;
  }
  function mountChart(id, series, opts) {
    const C = window.TravelCharts;
    if (!C) return;
    const el = document.getElementById(id);
    if (el) C.render(el, series, opts);
  }
  function toursForHotel(packages, hotel) {
    const aliases = [hotel.name].concat(hotel.name_aliases || []).map(normHotelName).filter(Boolean);
    return (packages || []).filter((p) => {
      const ch = p.cheapest || {};
      const blob = normHotelName((ch.split || "") + " " + (ch.hotel_name || ""));
      return aliases.some((a) => blob.indexOf(a) !== -1);
    });
  }

  async function renderHome() {
    const [cmp, sc, hotels, tours, hist] = await Promise.all([
      getJson("comparison.json"), getJson("scenarios.json"), getJson("hotels.json"),
      getJson("tours.json"), getJson("price_history.json")
    ]);
    const top = (cmp.top3_15_or_16_nights_in_window || [])[0] || {};
    const exact = cmp.if_depart_exactly_06_02_15_nights || {};
    const rec = (sc.items || []).find((x) => x.id === sc.recommended_id) || (sc.items || [])[0];
    const pack = bagPackages(tours.packages).find((p) => p.departure_date === top.departure_date && p.nights === top.nights && (p.cheapest && (p.cheapest.split || p.cheapest.hotel_name) || "").indexOf("PALETTE") !== -1) ||
      bagPackages(tours.packages).find((p) => p.departure_date === "05.02.2027" && p.nights === 15 && p.id_price === "121129438237");
    const series = findTourSeries(hist, pack);
    set("home-best", `
      <p class="hero-kicker">Лучший тур в окне 21/22 февраля</p>
      <p class="price hero-price">${esc(money(top.total_rub_for_two))}</p>
      <p class="hero-lead">${esc(top.title || "")}</p>
      <p class="muted">${esc(top.includes || "")}${top.quota != null ? " · квота " + esc(top.quota) : ""}</p>
      ${series ? sparkAndDelta(series.points, "price_for_two_rub") : ""}
      <p class="meta">Источник цены: <a href="${esc(top.source)}" target="_blank" rel="noopener noreferrer">bgoperator.ru</a> · проверка ${esc(top.checked_at || "30.11.2026")} (Europe/Moscow)</p>
      <div class="hero-actions">
        <a class="btn" href="/tour">Смотреть тур</a>
        <a class="ghost-btn" href="/hotels">Отели</a>
        <a class="ghost-btn" href="/map">Карта</a>
      </div>
      <details class="fold">
        <summary>Если вылет именно 06.02 — подробнее</summary>
        <p>Пакет на 06.02 и 15 ночей (обратно 22.02): <b>${esc(money(exact.total_rub_for_two))}</b>. ${esc(exact.includes || "")}${exact.quota != null ? ", квота " + esc(exact.quota) : ""}. ${esc(exact.note || "")}</p>
        ${sourceLine(exact.source, "проверка " + (exact.checked_at || "30.11.2026"))}
      </details>`);
    set("home-answers", `
      <a class="card icon-card" href="/tour">
        <span class="icon-badge" aria-hidden="true">✈</span>
        <p class="answer-kicker">Тур</p>
        <h3>Что купить в BG</h3>
        <p>Лучший в окне: <b>${esc(money(top.total_rub_for_two))}</b> за двоих, вылет ${esc(top.departure_date || "05.02")}, ${esc(top.nights)} ночей.</p>
      </a>
      <a class="card icon-card" href="/hotels">
        <span class="icon-badge" aria-hidden="true">⌂</span>
        <p class="answer-kicker">Отели</p>
        <h3>Сначала отель, потом тур</h3>
        <p>Название, место, отзывы, расстояние до пляжа и пирса. В карточке — подробности и пакеты BG.</p>
      </a>
      <a class="card icon-card" href="/map">
        <span class="icon-badge" aria-hidden="true">◉</span>
        <p class="answer-kicker">Карта</p>
        <h3>Отели и паромы</h3>
        <p>Паттайя, Ко Лан, Ко Самет, Ко Чанг: пирсы, аэропорт BKK, Экамай. Ссылки в Google и Яндекс.</p>
      </a>
      <a class="card icon-card" href="/route">
        <span class="icon-badge" aria-hidden="true">→</span>
        <p class="answer-kicker">Маршрут</p>
        <h3>${esc((rec && rec.title) || "Паттайя как база")}</h3>
        <p>${esc((rec && rec.why) || "Ко Лан — день из Паттайи. Самет и Чанг — комбо BG или свои отели после согласования.")}</p>
      </a>
      <a class="card icon-card" href="/transfers">
        <span class="icon-badge" aria-hidden="true">⛴</span>
        <p class="answer-kicker">Логистика</p>
        <h3>Трансферы и паромы</h3>
        <p>Как доехать до пирсов Ban Phe и Ко Чанга, сколько стоит билет по источникам.</p>
      </a>
      <a class="card icon-card" href="/budget">
        <span class="icon-badge" aria-hidden="true">₽</span>
        <p class="answer-kicker">Деньги</p>
        <h3>Бюджет и условия</h3>
        <p>Только посчитанные статьи. Еда не выдумана. Перед оплатой — условия BG и TDAC.</p>
      </a>`);
    const ranked = hotelList(hotels).filter((h) => h.rating && h.rating.score != null)
      .sort((a, b) => b.rating.score - a.rating.score)
      .slice(0, 4);
    const topHtml = ranked.map((h) => {
      const beach = beachWords((h.distances || {}).beach);
      return `<a class="put-road" href="${esc(hotelHref(h.id))}">
        <span class="put-road-label">${esc(placeTitle(h.destination, h.area))}${h.is_tour_hotel ? " · есть в туре BG" : ""}</span>
        <strong>${esc(h.name)}</strong>
        <span>${esc(fmtRating(h))} · ${esc(beach.short)}</span>
      </a>`;
    }).join("");
    set("home-hotels", `${topHtml || '<p class="muted">Нет отелей с оценкой.</p>'}`);
  }

  function tourCard(p, badge, hist) {
    const ch = p.cheapest || {};
    const series = findTourSeries(hist, p);
    return `<article class="card">
      ${badge ? `<p class="rank">${esc(badge)}</p>` : ""}
      <h3>${esc(p.route || p.name_ru)}</h3>
      <p class="price">${esc(money(p.price_for_two_rub))}</p>
      <p>Вылет ${esc(p.departure_date)}, ${esc(p.nights)} ночей, прилёт в Москву ${esc(p.moscow_back || "—")}</p>
      <p class="muted">${esc(ch.split || ch.hotel_name || "")}${ch.room ? " · " + esc(ch.room) : ""} · ${esc(mealsFromRoom(ch.room))} · квота ${esc(ch.quota != null ? ch.quota : "—")}</p>
      ${series ? sparkAndDelta(series.points, "price_for_two_rub") : `<p class="muted tip">Этот вариант в регулярной проверке цен пока не стоит отдельной серией.</p>`}
      ${sourcesFrom(p)}
    </article>`;
  }

  async function renderTour() {
    const [tours, cmp, hist] = await Promise.all([getJson("tours.json"), getJson("comparison.json"), getJson("price_history.json")]);
    const packs = bagPackages(tours.packages);
    const p0602 = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && p.id_price === "121129438237");
    const p0502 = packs.find((p) => p.departure_date === "05.02.2027" && p.nights === 15 && p.id_price === "121129438237");
    const samet = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && p.id_price === "121118355625");
    const chang = packs.find((p) => p.departure_date === "06.02.2027" && p.nights === 15 && p.id_price === "121118103587");
    const cheap = packs.filter((p) => p.in_window_21_22).sort((a, b) => a.price_for_two_rub - b.price_for_two_rub)[0];
    const cards = [
      p0602 && tourCard(p0602, "ДЛЯ ВЫЛЕТА ИМЕННО 06.02", hist),
      p0502 && tourCard(p0502, "ДЕШЕВЛЕ, ВЫЛЕТ 05.02, ОБРАТНО 21.02", hist),
      chang && tourCard(chang, "КОМБО С КО ЧАНГОМ", hist),
      samet && tourCard(samet, "КОМБО С КО САМЕТОМ", hist)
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
    const [hotels, transport, weather, booking, places, hhist] = await Promise.all([
      getJson("hotels.json"), getJson("transport.json"), getJson("weather.json"), getJson("booking.json"),
      getJson("places.json"), getJson("hotel_price_history.json")
    ]);
    const intro = placeIntro(key);
    const list = hotelList(hotels).filter((h) => h.destination === key);
    const ranked = sortHotels(list.filter((h) => h.rating && h.rating.score != null), "rating");
    const show = (ranked.length ? ranked : list);
    const hotelHtml = show.map((h) => hotelCard(h, { compact: true, hist: hhist })).join("") || "<p class=\"muted\">Отдельный список отелей для этого места в съёмке не собрался.</p>";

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

    const pierIds = PLACE_PIERS[key] || [];
    const placePts = (places.places || []).filter((p) => pierIds.indexOf(p.id) !== -1);
    const noCoord = list.filter((h) => !(h.coordinates && h.coordinates.lat != null));
    const missingNote = noCoord.length
      ? `<p class="muted tip">Без маркера (координат в OSM не нашли): ${esc(noCoord.map((h) => h.name).join(", "))}.</p>`
      : "";

    set("place-body", `
      <section class="card"><h2>Как добраться</h2><p>${esc(intro.how)}</p><p class="meta"><a href="/transfers">Все переезды одним списком</a> · <a href="/map">Общая карта</a></p>${trHtml}</section>
      <section class="card" style="margin-top:1rem">
        <h2>Карта местности</h2>
        <p class="muted">Пирсы и отели, у которых есть координаты OSM. Слой «что рядом» через Overpass в этой съёмке не получен.</p>
        <div id="place-map" class="mini-map"></div>
        ${missingNote}
        <p class="source">Координаты: ${esc(places.note || "OpenStreetMap Nominatim")}, проверка ${esc(places.checked_at || "30.11.2026")}.</p>
      </section>
      <section style="margin-top:1rem">
        <div class="section-head"><h2>Отели здесь</h2><a class="ghost-btn" href="/hotels">Все отели</a></div>
        <p class="muted">Сначала отель — отзывы и расположение. Пакеты BG и подробности на странице отеля. Перед оплатой сверьте площадку, которая принимает вашу карту.</p>
        <div style="margin:.6rem 0">${bookLinks}</div>
        <div class="hotel-grid">${hotelHtml}</div>
        <p class="source">${esc(hotels.source_used || "")} ${CHECK}</p>
        <p class="meta">${esc(booking.deposit_note || "")}</p>
      </section>
      <section class="card" style="margin-top:1rem"><h2>Пляжи и погода</h2>
        <p>${esc(intro.beaches)}</p>
        ${sea && typeof sea === "object" ? `<p>Море в феврале, 10-летняя витрина: ${esc(sea.avg_c)} °C.</p>${sourceLine(sea.source)}` : (typeof sea === "string" ? `<p>${esc(sea)}</p>` : "")}
        ${wx ? `<p>Архив Open-Meteo, февраль 2026 (не прогноз на 2027): средняя ${esc(wx.mean_c)} °C, осадки ${esc(wx.precip_sum_mm)} мм.</p>${sourceLine(wx.source)}` : ""}
        <p class="meta"><a href="/route">Вернуться к сценариям маршрута</a></p>
      </section>`);
    if (window.TravelMap) {
      window.TravelMap.init(document.getElementById("place-map"), {
        places: placePts,
        allPlaces: places.places || [],
        hotels: list,
        hotelHref: hotelHref,
        maxZoom: 13
      });
    }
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

  async function renderStats() {
    const hist = await getJson("price_history.json");
    const series = (hist.series || []).filter((s) => s.tracked !== false);
    const fx = hist.fx || {};
    const tableRows = series.map((s) => {
      const pts = s.points || [];
      const last = pts[pts.length - 1];
      const prev = pts.length > 1 ? pts[pts.length - 2] : null;
      let delta = "пока не с чем сравнить";
      if (prev && last && prev.price_for_two_rub != null && last.price_for_two_rub != null) {
        const d = last.price_for_two_rub - prev.price_for_two_rub;
        delta = (d > 0 ? "+" : "") + money(d);
      }
      const badge = s.in_window ? `<span class="badge-ok">окно 21/22</span>` : `<span class="badge-no">вне окна</span>`;
      return `<tr><td>${esc(s.label)} ${badge}</td><td class="num">${esc(money(s.last_price_for_two_rub))}</td><td class="num">${esc(delta)}</td><td>${esc(formatAt(s.last_checked_at))}</td><td class="num">${esc(pts.length)}</td></tr>`;
    }).join("");
    let hotelBlock = "";
    let hotelSeries = [];
    try {
      const hh = await getJson("hotel_price_history.json");
      const hs = (hh.series || []).filter((s) => s.tracked !== false);
      hotelSeries = hs;
      const hrows = hs.map((s) => {
        const pts = s.points || [];
        const dlt = window.TravelCharts ? window.TravelCharts.priceDelta(pts, "price_per_night_rub") : { text: "—" };
        return `<tr><td>${esc(s.name || s.id)}</td><td class="num">${esc(s.last_price_per_night_rub != null ? money(s.last_price_per_night_rub) + " / ночь" : "—")}</td><td>${esc(dlt.text)}</td><td>${esc(formatAt(s.last_checked_at))}</td><td class="num">${esc(pts.length)}</td></tr>`;
      }).join("");
      const awaiting = (hh.awaiting_price || []).map((a) => esc(a.name || a.id)).join(", ");
      hotelBlock = `<h2 style="margin-top:1.6rem">Отели, цена за ночь</h2>
        <p class="muted">${esc(hh.note || "")}</p>
        <p class="muted tip">Обновление: <code>python3 scripts/check_hotel_prices.py --from-snapshot snapshot.json</code></p>
        <div id="chart-hotels" class="chart-host"></div>
        <table class="price-table"><caption>Снимок на 07–22.02.2027, 2 взрослых, «цены от» где указано</caption>
          <thead><tr><th>Отель</th><th class="num">Цена</th><th>Изменение</th><th>Проверено</th><th class="num">Точек</th></tr></thead>
          <tbody>${hrows}</tbody></table>
        ${awaiting ? `<p class="muted tip">Ждут первую цену (отели туров BG): ${awaiting}.</p>` : ""}`;
    } catch (e) {
      hotelBlock = `<p class="muted tip">Историю цен отелей загрузить не удалось: ${esc(e && e.message ? e.message : e)}</p>`;
    }

    set("stats-body", `<p class="muted">${esc(hist.note || "")}</p>
      <p class="muted tip">${esc(window.TravelCharts ? window.TravelCharts.HISTORY_NOTE : "")} Туры: <code>python3 scripts/check_prices.py</code>. Отели: <code>python3 scripts/check_hotel_prices.py --from-snapshot snapshot.json</code></p>
      <div class="kv"><span>USD / EUR / THB (ЦБ, дата курса ${esc(fx.cbr_date || "—")})</span><b>${esc(fx.usd_rub)} / ${esc(fx.eur_rub)} / ${esc(fx.thb_rub)}</b></div>
      ${sourceLine(fx.source)}
      <h2>Туры BG, за двоих</h2>
      <div id="chart-tours" class="chart-host"></div>
      <table class="price-table"><caption>Ключевые варианты, за двоих, ₽</caption>
        <thead><tr><th>Вариант</th><th class="num">Цена</th><th class="num">Δ</th><th>Проверено</th><th class="num">Точек</th></tr></thead>
        <tbody>${tableRows}</tbody></table>
      ${hotelBlock}`);
    const tourChart = series.map((s, i) => ({
      label: s.label,
      color: (window.TravelCharts && window.TravelCharts.COLORS[i % 10]),
      points: s.points
    }));
    mountChart("chart-tours", tourChart, { key: "price_for_two_rub", aria: "Цены туров BG за двоих по датам проверки" });
    if (hotelSeries.length) {
      const hotelChart = hotelSeries.filter((s) => (s.points || []).length).slice(0, 8).map((s, i) => ({
        label: s.name || s.id,
        color: (window.TravelCharts && window.TravelCharts.COLORS[i % 10]),
        points: s.points
      }));
      mountChart("chart-hotels", hotelChart, { key: "price_per_night_rub", aria: "Цены отелей за ночь по датам проверки" });
    }
  }

  function hotelList(data) {
    if (!data) return [];
    if (Array.isArray(data.items) && data.items.length) return data.items;
    const out = [];
    const grouped = data.hotels || {};
    Object.keys(grouped).forEach((k) => (grouped[k] || []).forEach((h) => out.push(h)));
    return out;
  }
  function nightRub(h) {
    const p = (h && h.price) || h || {};
    if (p.per_night_rub != null) return p.per_night_rub;
    if (p.per_night_rub_converted != null) return p.per_night_rub_converted;
    if (h.price_per_night_rub != null) return h.price_per_night_rub;
    if (h.price_per_night_rub_converted != null) return h.price_per_night_rub_converted;
    return null;
  }
  function fmtRating(h) {
    const r = h.rating;
    if (!r || r.score == null) return "нет данных";
    const cnt = r.reviews_count != null ? r.reviews_count + " отзывов" : "";
    const plat = r.platform ? " (" + r.platform + ")" : "";
    return r.score + "/" + (r.scale || 10) + (cnt ? " · " + cnt : "") + plat;
  }
  function locLabel(h) {
    const v = h.location_score && h.location_score.value;
    return v != null ? " · удобство " + v + "/10" : "";
  }
  function scoreBar(label, value, max) {
    if (value == null) return `<p class="muted">${esc(label)}: нет данных</p>`;
    const pct = Math.max(0, Math.min(100, (Number(value) / (max || 10)) * 100));
    return `<div class="score-bar"><span>${esc(label)}</span><span class="num">${esc(value)}</span><span class="score-track"><i style="width:${pct}%"></i></span></div>`;
  }
  function distLine(d, title) {
    if (!d) return `<div class="kv"><span>${esc(title)}</span><b>нет данных</b></div>`;
    const val = d.meters != null ? (d.meters + " м · " + (d.label || "")) : (d.label || "нет данных");
    const method = d.method ? " (" + d.method + ")" : "";
    return `<div class="kv"><span>${esc(title)}</span><b>${esc(val)}${esc(method)}</b></div>` + (d.note ? `<p class="tip muted">${esc(d.note)}</p>` : "") + (d.url ? sourceLine(d.url) : "");
  }
  function normHotelName(s) {
    return String(s || "").toUpperCase().replace(/\s+/g, " ").replace(/\s+\d\s*\*/g, "").trim();
  }
  function matchTourHotel(list, rawName) {
    const n = normHotelName(rawName);
    if (!n) return null;
    return list.find((h) => {
      const aliases = [h.name].concat(h.name_aliases || []).map(normHotelName);
      return aliases.some((a) => a && (n === a || n.indexOf(a) !== -1 || a.indexOf(n) !== -1));
    }) || null;
  }

  function hotelCard(h, opts) {
    opts = opts || {};
    const price = nightRub(h);
    const priceNote = (h.price && (h.price.price_per_night_note || "")) || h.price_note || "";
    const beach = beachWords((h.distances || {}).beach);
    const pier = (h.distances || {}).pier;
    const r = h.rating;
    const rate = r && r.score != null
      ? `<span class="rate-num">${esc(r.score)}</span><span class="rate-scale">/${esc(r.scale || 10)}</span>`
      : `<span class="rate-none">нет оценки</span>`;
    const rateSrc = r && r.score != null
      ? `${esc(r.reviews_count != null ? r.reviews_count + " отзывов" : "")}${r.platform ? " · " + esc(r.platform) : ""}`
      : (r && r.label ? esc(r.label) + (r.platform ? " · " + esc(r.platform) : "") + " — общую цифру в этой съёмке не сняли" : "отзывы: нет данных");
    const hs = opts.hist ? findHotelSeries(opts.hist, h.id) : null;
    const spark = hs ? sparkAndDelta(hs.points, "price_per_night_rub") : "";
    const priceLine = price != null
      ? (esc(money(price)) + " / ночь")
      : (h.is_tour_hotel ? "цена тура за двоих — на странице отеля" : "цена на даты поездки: нет данных");
    const chips = [
      h.is_tour_hotel ? '<span class="chip">есть в туре BG</span>' : "",
      (h.top_score && h.top_score.incomplete) ? '<span class="chip warn">расстояния неполные</span>' : ""
    ].filter(Boolean).join(" ");
    return `<a class="card hotel-teaser" id="${esc(h.id)}" href="${esc(hotelHref(h.id))}">
      <p class="place-line">${esc(placeTitle(h.destination, h.area))}</p>
      <h3>${esc(h.name)}</h3>
      <div class="teaser-rate">${rate}<span class="rate-src">${rateSrc}</span></div>
      <p class="loc-plain">${esc(beach.short)}${pier && pier.label ? " · " + esc(pier.label) + (pier.method ? " (" + esc(pier.method) + ")" : "") : ""}</p>
      <p class="price price-sm">${priceLine}</p>
      ${spark}
      ${chips ? `<p class="tags">${chips}</p>` : ""}
      ${priceNote ? `<p class="muted tip">${esc(priceNote)}</p>` : ""}
    </a>`;
  }
  function renderHotelFilters(state) {
    const dests = [["", "Все места"], ["pattaya", "Паттайя"], ["ko_larn", "Ко Лан"], ["ko_samet", "Ко Самет"], ["ko_chang", "Ко Чанг"], ["bangkok", "Бангкок"]];
    const sorts = [["top", "по топу"], ["rating", "по рейтингу"], ["location", "по удобству"], ["price", "по цене"]];
    return `
      <label>Место <select id="f-dest">${dests.map(([v, l]) => `<option value="${v}"${state.dest===v?" selected":""}>${l}</option>`).join("")}</select></label>
      <label>Сортировка <select id="f-sort">${sorts.map(([v, l]) => `<option value="${v}"${state.sort===v?" selected":""}>${l}</option>`).join("")}</select></label>
      <label><input type="checkbox" id="f-tour"${state.tour?" checked":""}> только отели туров BG</label>
      <label><input type="checkbox" id="f-rated"${state.rated?" checked":""}> только с оценкой</label>`;
  }
  function sortHotels(list, sort) {
    const copy = list.slice();
    const keyFns = {
      top: (h) => (h.top_score && h.top_score.value) || -1,
      rating: (h) => {
        const r = h.rating;
        if (!r || r.score == null) return -1;
        return r.score * (10 / (r.scale || 10));
      },
      location: (h) => (h.location_score && h.location_score.value) || -1,
      price: (h) => { const n = nightRub(h); return n == null ? Infinity : n; }
    };
    const fn = keyFns[sort] || keyFns.top;
    copy.sort((a, b) => {
      const va = fn(a), vb = fn(b);
      if (sort === "price") return va - vb;
      return vb - va;
    });
    return copy;
  }

  async function renderHotels() {
    const [data, tours, hhist] = await Promise.all([getJson("hotels.json"), getJson("tours.json"), getJson("hotel_price_history.json")]);
    const all = hotelList(data);
    const formula = data.location_score_formula || {};
    if (location.hash) {
      const id = location.hash.slice(1);
      const hit = all.find((h) => h.id === id);
      if (hit) { location.replace(hotelHref(hit.id)); return; }
    }
    const state = { dest: "", sort: "rating", tour: false, rated: false };
    const host = document.getElementById("hotel-filters");
    const formulaBox = document.getElementById("formula-box");
    if (formulaBox) {
      formulaBox.innerHTML = `<details class="fold" open>
        <summary>Как читать оценки — коротко</summary>
        <p>Сначала смотрите оценку гостей и число отзывов с площадки (Booking.com, Agoda и т.д.) — это живые отзывы. «Удобство расположения» ниже — понятными словами: у пляжа, близко, пешком, далеко. Сводный «топ-балл» вроде 8.74 — не оценка площадки, а наша смесь рейтинга гостей (60%) и расстояний (40%), только если есть цифры.</p>
        <p class="muted tip">${esc(formula.explanation || "")}</p>
        <p class="meta">${esc(data.source_used || "")}</p>
      </details>`;
    }
    function draw() {
      let list = all.slice();
      if (state.dest) list = list.filter((h) => h.destination === state.dest);
      if (state.tour) list = list.filter((h) => h.is_tour_hotel);
      if (state.rated) list = list.filter((h) => h.rating && h.rating.score != null);
      list = sortHotels(list, state.sort);
      const tourTop = sortHotels(all.filter((h) => h.is_tour_hotel && h.rating && h.rating.score != null), "rating");
      const byDest = ["pattaya", "ko_larn", "ko_samet", "ko_chang", "bangkok"].map((d) => {
        const items = sortHotels(list.filter((h) => h.destination === d && h.rating && h.rating.score != null), state.sort === "price" ? "price" : "rating").slice(0, 4);
        if (!items.length) return "";
        return `<section style="margin-top:1.2rem">
          <div class="section-head"><h2>${esc(PLACE_RU[d])}</h2></div>
          <div class="hotel-grid">${items.map((h) => hotelCard(h, { hist: hhist })).join("")}</div>
        </section>`;
      }).join("");
      const packs = bagPackages(tours.packages).filter((p) => p.in_window_21_22).sort((a, b) => a.price_for_two_rub - b.price_for_two_rub).slice(0, 8);
      const tourRows = packs.map((p) => {
        const ch = p.cheapest || {};
        const hotel = matchTourHotel(all, ch.hotel_name);
        const rate = hotel ? fmtRating(hotel) : "нет данных";
        const loc = hotel ? beachWords((hotel.distances || {}).beach).short : "нет данных";
        const hotelCell = hotel ? `<a href="${esc(hotelHref(hotel.id))}">${esc(hotel.name)}</a>` : esc(ch.hotel_name || "—");
        return `<tr><td>${esc(p.route || p.name_ru)}</td><td>${esc(p.departure_date)}</td><td class="num">${esc(p.nights)}</td><td class="num">${esc(money(p.price_for_two_rub))}</td><td>${hotelCell}</td><td>${esc(rate)}</td><td>${esc(loc)}</td><td class="num">${esc(ch.quota != null ? ch.quota : "—")}</td></tr>`;
      }).join("");
      set("hotels-body", `
        ${state.dest || state.tour || state.rated ? "" : byDest}
        <section class="card" style="margin-top:1.5rem">
          <h2>Туры BG в окне 21/22 февраля</h2>
          <p class="muted">Пакеты с багажом, по цене за двоих. Отель — ссылка на его страницу, не наоборот.</p>
          <table class="price-table">
            <thead><tr><th>Тур</th><th>Вылет</th><th class="num">Ночей</th><th class="num">За двоих</th><th>Отель</th><th>Отзывы отеля</th><th>Расположение</th><th class="num">Квота</th></tr></thead>
            <tbody>${tourRows}</tbody>
          </table>
        </section>
        <section style="margin-top:1.5rem">
          <div class="section-head"><h2>${state.dest || state.tour || state.rated ? "Под фильтром" : "Все отели"}</h2></div>
          <div class="hotel-grid">${list.map((h) => hotelCard(h, { hist: hhist })).join("") || '<p class="muted">Нет отелей по фильтру.</p>'}</div>
        </section>`);
      if (host && !host.dataset.bound) {
        host.innerHTML = renderHotelFilters(state);
        host.dataset.bound = "1";
        const bind = (id, fn) => { const n = document.getElementById(id); if (n) n.onchange = fn; };
        bind("f-dest", (e) => { state.dest = e.target.value; draw(); });
        bind("f-sort", (e) => { state.sort = e.target.value; draw(); });
        bind("f-tour", (e) => { state.tour = e.target.checked; draw(); });
        bind("f-rated", (e) => { state.rated = e.target.checked; draw(); });
      }
    }
    if (host) host.innerHTML = renderHotelFilters(state);
    const bind = (id, fn) => { const n = document.getElementById(id); if (n) n.onchange = fn; };
    bind("f-dest", (e) => { state.dest = e.target.value; draw(); });
    bind("f-sort", (e) => { state.sort = e.target.value; draw(); });
    bind("f-tour", (e) => { state.tour = e.target.checked; draw(); });
    bind("f-rated", (e) => { state.rated = e.target.checked; draw(); });
    draw();
  }

  async function renderHotel() {
    const id = document.body.dataset.hotel;
    const [data, tours, places, thist, hhist] = await Promise.all([
      getJson("hotels.json"), getJson("tours.json"), getJson("places.json"),
      getJson("price_history.json"), getJson("hotel_price_history.json")
    ]);
    const all = hotelList(data);
    const h = all.find((x) => x.id === id);
    const root = document.getElementById("hotel-page");
    if (!h) {
      if (root) root.innerHTML = `<p class="empty">Такого отеля в базе нет. <a href="/hotels">Ко всем отелям</a></p>`;
      return;
    }
    document.title = h.name + " · travel.motomov.ru";
    const r = h.rating || {};
    const rs = h.review_summary || {};
    const beach = beachWords((h.distances || {}).beach);
    const price = nightRub(h);
    const hs = findHotelSeries(hhist, h.id);
    const awaiting = (hhist.awaiting_price || []).find((a) => a.id === h.id || a.hotel_id === h.id);
    const c = h.coordinates && h.coordinates.lat != null ? h.coordinates : null;
    const TM = window.TravelMap;
    let nearHtml = "нет данных";
    if (c && TM) {
      const near = TM.nearestPier(c.lat, c.lon, places.places || []);
      if (near) {
        nearHtml = TM.fmtMeters(near.meters) + " до " + (near.place.name_ru || near.place.name) + " (по прямой, не маршрут по дороге)";
      }
    } else if (!c) {
      nearHtml = "нет данных — координаты отеля в OSM не нашли";
    }
    const storedPier = (h.distances || {}).pier;
    const officialPier = storedPier && (storedPier.label || (storedPier.meters != null ? storedPier.meters + " м" : ""));
    const rateBlock = r.score != null
      ? `<p class="teaser-rate"><span class="rate-num">${esc(r.score)}</span><span class="rate-scale">/${esc(r.scale || 10)}</span>
           <span class="rate-src">${esc(r.reviews_count != null ? r.reviews_count + " отзывов" : "")}${r.platform ? " · " + esc(r.platform) : ""}${r.label ? " · " + esc(r.label) : ""}</span></p>
         ${r.url ? sourceLine(r.url, (r.platform || "") + ", проверка " + (r.checked_at || "30.11.2026")) : ""}`
      : `<p>Общая оценка гостей: <b>нет данных</b>${r.label ? " (" + esc(r.label) + ")" : ""}${r.reviews_count != null ? ", отзывов " + esc(r.reviews_count) : ""}${r.platform ? ", " + esc(r.platform) : ""}.</p>
         ${r.note ? `<p class="muted tip">${esc(r.note)}</p>` : ""}
         ${r.url ? sourceLine(r.url, "проверка " + (r.checked_at || "30.11.2026")) : ""}`;
    const subs = r.subscores ? `<div class="subscore-grid">${Object.keys(r.subscores).map((k) => {
      const labels = { location: "расположение", staff: "персонал", service: "сервис", cleanliness: "чистота", comfort: "комфорт", value: "цена/качество", facilities: "удобства", amenities: "удобства", wifi: "Wi‑Fi" };
      return scoreBar(labels[k] || k, r.subscores[k], 10);
    }).join("")}</div>` : "";
    const also = r.also && r.also.score != null
      ? `<p class="muted">Ещё: ${esc(r.also.score)}/${esc(r.also.scale || 10)}${r.also.reviews_count != null ? ", " + r.also.reviews_count + " отзывов" : ""} (${esc(r.also.platform || "")}). ${r.also.url ? `<a href="${esc(r.also.url)}" target="_blank" rel="noopener noreferrer">источник</a>` : ""} Проверка ${esc(r.also.checked_at || "")}.</p>`
      : "";
    const pros = (rs.pros || []).map((x) => `<li>${esc(x)}</li>`).join("");
    const cons = (rs.cons || []).map((x) => `<li>${esc(x)}</li>`).join("");
    const quotes = (rs.quotes || []).map((q) => `<blockquote class="quote">«${esc(q.text)}»<cite>${esc([q.author, q.source].filter(Boolean).join(", "))}</cite></blockquote>`).join("");
    const links = (h.booking_links || []).map((l) => `<a class="ghost-btn" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.name)}</a>`).join(" ");
    const packs = toursForHotel(tours.packages, h).filter((p) => p.baggage !== false);
    const packRows = packs.sort((a, b) => {
      if (a.in_window_21_22 !== b.in_window_21_22) return a.in_window_21_22 ? -1 : 1;
      return a.price_for_two_rub - b.price_for_two_rub;
    }).map((p) => {
      const ch = p.cheapest || {};
      const badge = p.in_window_21_22 ? '<span class="badge-ok">окно 21/22</span>' : '<span class="badge-no">вне окна</span>';
      const href = p.source || tours.search_form_url;
      return `<tr class="${p.in_window_21_22 ? "in-window" : ""}">
        <td>${esc(p.departure_date)}</td>
        <td class="num">${esc(p.nights)}</td>
        <td>${esc(p.moscow_back || "—")} ${badge}</td>
        <td class="num">${esc(money(p.price_for_two_rub))}</td>
        <td>${esc(mealsFromRoom(ch.room))}${ch.room ? " · " + esc(ch.room) : ""}</td>
        <td class="num">${esc(ch.quota != null ? ch.quota : "—")}</td>
        <td>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">bgoperator</a>` : "—"}</td>
      </tr>`;
    }).join("");
    const relatedSeries = (thist.series || []).filter((s) => packs.some((p) => String(p.id_price) === String(s.id_price) && p.departure_date === s.departure_date && Number(p.nights) === Number(s.nights)));
    const topExpl = h.top_score && h.top_score.value != null
      ? `<details class="fold"><summary>Откуда цифра «сводный балл ${esc(h.top_score.value)}»</summary>
           <p>Это не оценка площадки, а наша смесь: 60% нормализованной оценки гостей и 40% удобства по расстояниям. Для выбора надёжнее смотреть оценку гостей и слова про пляж / пирс выше.</p>
           ${h.top_score.note ? `<p class="muted tip">${esc(h.top_score.note)}</p>` : ""}
         </details>`
      : "";
    const locScore = h.location_score && h.location_score.value != null
      ? `<p class="muted tip">Числовая оценка удобства по расстояниям: ${esc(h.location_score.value)}/10${h.location_score.note ? " · " + esc(h.location_score.note) : ""}.</p>`
      : "";
    const desc = h.tour_role
      ? `<p>${esc(h.tour_role)}</p>`
      : `<p>${esc(h.name)} — отель в районе «${esc(placeTitle(h.destination, h.area))}». Ниже только то, что есть в источниках на 30.11.2026.</p>`;
    const noMap = c
      ? ""
      : `<p class="empty">Координаты отеля: нет данных. В OSM Nominatim точка не нашлась, маркер не ставим.</p>`;
    const priceBlock = price != null
      ? `<p class="price">${esc(money(price))} / ночь</p>
         <p class="muted">${esc((h.price && (h.price.price_per_night_note || h.price.note)) || h.price_note || "«Цены от», не финальный checkout.")}</p>
         ${h.price && h.price.link ? sourceLine(h.price.link, (h.price.source || "") + ", " + (h.price.checked_at || "")) : ""}`
      : (h.is_tour_hotel
        ? `<p class="price">Цена тура за двоих</p><p class="muted">Отдельной цены за ночь в этой съёмке нет. Пакеты BG с этим отелем — в таблице ниже.</p>`
        : `<p>Цена на даты поездки: <b>нет данных</b>.</p>`);

    if (root) root.innerHTML = `
      <p class="crumb"><a href="/hotels">Отели</a> · ${esc(placeTitle(h.destination, h.area))}</p>
      <section class="page-intro hotel-intro">
        ${h.is_tour_hotel ? '<span class="chip">есть в туре BG</span>' : ""}
        <h1>${esc(h.name)}</h1>
        <p class="bio">${esc(placeTitle(h.destination, h.area))}${h.address ? " · " + esc(h.address) : ""}</p>
        ${rateBlock}
        ${subs}${also}
        ${desc}
      </section>
      <section class="card">
        <h2>Расположение простыми словами</h2>
        <p class="loc-plain loc-lg">${esc(beach.short)}</p>
        ${distLine((h.distances || {}).beach, "До пляжа")}
        ${distLine((h.distances || {}).pier, h.destination === "bangkok" ? "До BTS / транспорта" : "До пирса (как в карточке отеля)")}
        ${distLine((h.distances || {}).shop, "До 7-Eleven")}
        <div class="kv"><span>Ближайший пирс на нашей карте</span><b>${esc(nearHtml)}</b></div>
        ${locScore}
        ${topExpl}
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Что рядом и карта</h2>
        ${c ? `<div id="hotel-map" class="mini-map"></div>${TM ? TM.mapButtons(c.lat, c.lon) : ""}
          <p class="source">Координаты: ${esc(c.source || "OpenStreetMap Nominatim")}${c.url ? " · " + `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Nominatim</a>` : ""}, проверка ${esc(c.checked_at || "30.11.2026")}. Слой 7-Eleven / рынков через Overpass в этой съёмке не получен.</p>`
          : noMap + `<p class="muted"><a href="/map">Общая карта пирсов и других отелей</a></p>`}
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Плюсы и минусы из отзывов</h2>
        ${pros || cons ? `<div class="proscons"><div><h3>Плюсы</h3><ul>${pros || "<li>в этой съёмке отдельно не выделены</li>"}</ul></div>
          <div><h3>Минусы</h3><ul>${cons || "<li>в этой съёмке отдельно не выделены</li>"}</ul></div></div>` : `<p class="muted">Выжимки отзывов нет.</p>`}
        ${quotes}
        ${rs.note ? `<p class="muted tip">${esc(rs.note)}</p>` : ""}
        ${rs.source ? sourceLine(rs.source, "проверка " + (rs.checked_at || "30.11.2026")) : ""}
        <div style="margin-top:.6rem">${links}</div>
      </section>
      <section class="card" style="margin-top:1rem">
        <h2>Цена</h2>
        ${priceBlock}
        ${hs ? sparkAndDelta(hs.points, "price_per_night_rub") + `<div id="chart-hotel" class="chart-host"></div>` : (awaiting ? `<p class="muted tip">Первой цены за ночь ещё нет (отель тура BG, ждёт снимок).</p>` : "")}
      </section>
      <section style="margin-top:1.2rem">
        <div class="section-head"><h2>Туры BG с этим отелем</h2></div>
        ${packRows ? `<div class="card"><table class="price-table">
          <caption>Пакеты с багажом, где этот отель есть в составе. Цена за двоих, источник bgoperator.ru, проверка 30.11.2026.</caption>
          <thead><tr><th>Вылет</th><th class="num">Ночей</th><th>Прилёт в Москву</th><th class="num">За двоих</th><th>Питание</th><th class="num">Квота</th><th>Ссылка</th></tr></thead>
          <tbody>${packRows}</tbody>
        </table>
        ${relatedSeries.length ? `<div id="chart-hotel-tours" class="chart-host"></div>` : ""}
        </div>` : `<p class="muted">В найденных пакетах BG этот отель не встречается. ${h.is_tour_hotel ? "Он числится отелем тура, но в текущей выдаче дешёвых пакетов его имени нет." : ""}</p>`}
      </section>`;
    const pierIds = PLACE_PIERS[h.destination] || [];
    const placePts = (places.places || []).filter((p) => pierIds.indexOf(p.id) !== -1);
    if (c && TM) {
      TM.init(document.getElementById("hotel-map"), {
        places: placePts,
        allPlaces: places.places || [],
        hotels: [h],
        hotelHref: hotelHref,
        maxZoom: 14
      });
    }
    if (hs) mountChart("chart-hotel", [{ label: h.name + " / ночь", points: hs.points }], { key: "price_per_night_rub", aria: "Цена отеля за ночь" });
    if (relatedSeries.length) {
      mountChart("chart-hotel-tours", relatedSeries.map((s) => ({ label: s.label, points: s.points })), { key: "price_for_two_rub", aria: "Цены туров с этим отелем" });
    }
  }

  async function renderMap() {
    const [places, hotels] = await Promise.all([getJson("places.json"), getJson("hotels.json")]);
    const all = hotelList(hotels);
    const withCoord = all.filter((h) => h.coordinates && h.coordinates.lat != null);
    const without = all.filter((h) => !(h.coordinates && h.coordinates.lat != null));
    const missingKnown = places.missing_coordinates || [];
    set("map-note", `<p class="muted">${esc(places.note || "")}</p>
      <p class="muted tip">${esc(places.overpass || "Слой «что рядом» (7-Eleven, рынки, пляжи) через Overpass не получен — не показываем.")}</p>`);
    const legend = `
      <div class="map-legend-list">
        <span><i style="background:#2c6b3c"></i>отели Паттайя / Джомтьен</span>
        <span><i style="background:#3d6b8a"></i>отели Ко Лан</span>
        <span><i style="background:#b8860b"></i>отели Ко Самет</span>
        <span><i style="background:#8a3d5c"></i>отели Ко Чанг</span>
        <span><i style="background:#5c645c"></i>отели Бангкок</span>
        <span><i style="background:#1f4e79"></i>пирсы и терминалы</span>
        <span><i style="background:#333"></i>аэропорт BKK</span>
        <span><i style="background:#6a4c2a"></i>автовокзал Экамай</span>
      </div>`;
    set("map-legend", legend);
    const placeList = (places.places || []).map((p) => `<li><b>${esc(p.name_ru || p.name)}</b> — ${esc(p.role || "")}. Источник: OSM Nominatim, проверка ${esc(p.checked_at)}.</li>`).join("");
    const missList = without.map((h) => {
      const known = missingKnown.find((m) => m.id === h.id);
      return `<li><a href="${esc(hotelHref(h.id))}">${esc(h.name)}</a> — нет данных${known && known.reason ? " (" + esc(known.reason) + ")" : " (координаты OSM не нашли)"}.</li>`;
    }).join("");
    set("map-list", `<details class="fold" open><summary>Что стоит на карте (${esc((places.places || []).length)} точек + ${esc(withCoord.length)} отелей)</summary><ul class="plain-list">${placeList}</ul></details>
      <details class="fold"><summary>Отели без маркера — нет данных (${esc(without.length)})</summary><ul class="plain-list">${missList || "<li>все отели с координатами</li>"}</ul></details>`);
    if (window.TravelMap) {
      window.TravelMap.init(document.getElementById("main-map"), {
        places: places.places || [],
        allPlaces: places.places || [],
        hotels: withCoord,
        hotelHref: hotelHref,
        maxZoom: 8
      });
    }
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
    stats: renderStats,
    hotels: renderHotels,
    hotel: renderHotel,
    map: renderMap
  }[page];
  if (run) {
    run().catch((err) => {
      const root = document.querySelector("[id$='-body'], #home-answers, #home-hotels, #home-best, #tour-best, #hotels-body, #tour-grid, #hotel-page, #main-map");
      const msg = `<p class="empty">Не удалось загрузить данные: ${esc(err && err.message ? err.message : err)}</p>`;
      if (root) root.innerHTML = msg;
      console.error(err);
    });
  }
})();
