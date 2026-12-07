import {
  bagPackages,
  findTourSeries,
  hotelHref,
  mealsFromRoom,
  matchTourHotel,
  money,
  sourceLabel,
} from "./format";

const MONTHS_RU = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

export type StayStep = {
  place: string;
  nights: number | null;
  hotelName: string;
  hotelId?: string;
  href?: string;
  stars?: number | null;
  rating?: { score: number; scale: number; reviews?: number; platform: string } | null;
  unresolved?: boolean;
};

export type IncludeItem = {
  key: string;
  label: string;
  ok: boolean;
  note?: string;
};

export type TourView = {
  key: string;
  kind: "pattaya" | "bkk_pattaya" | "samet" | "chang" | "other";
  kindLabel: string;
  title: string;
  departure_date: string;
  departure_label: string;
  moscow_back: string;
  back_label: string;
  nights: number;
  in_window: boolean;
  preferred: boolean;
  baggage: boolean;
  price_for_two_rub: number;
  meals: string;
  room?: string;
  quota?: string | number | null;
  seats_label?: string;
  steps: StayStep[];
  route_line: string;
  included: IncludeItem[];
  pros: string[];
  cons: string[];
  source?: string;
  source_label: string;
  checked_at?: string;
  checked_label: string;
  from_history: boolean;
  series?: any;
  badges: { text: string; tone: "gold" | "leaf" | "sea" | "warn" | "neutral" }[];
  cheapest_in_window?: boolean;
  recommended?: boolean;
  official_samet?: boolean;
  backup?: boolean;
  airline?: string;
};

export function formatRuDay(dmy?: string | null): string {
  if (!dmy) return "—";
  const m = String(dmy).trim().match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?/);
  if (!m) return String(dmy);
  const day = String(Number(m[1]));
  const month = MONTHS_RU[Number(m[2]) - 1];
  if (!month) return String(dmy);
  return day + " " + month;
}

export function formatCheckLabel(raw?: string | null): string {
  if (!raw) return "";
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (iso) {
    const dmy = iso[3] + "." + iso[2] + "." + iso[1];
    if (iso[4]) return dmy + ", " + iso[4] + ":" + iso[5] + " Europe/Moscow";
    return dmy;
  }
  const dmy = s.match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  if (dmy) return s;
  try {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return (
        d.toLocaleString("ru-RU", {
          timeZone: "Europe/Moscow",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }) + " Europe/Moscow"
      );
    }
  } catch {
    /* keep raw */
  }
  return s;
}

export function prettyHotelName(raw?: string | null): string {
  if (!raw) return "";
  let s = String(raw).trim();
  if (/^\d{8,}$/.test(s)) return "";
  s = s.replace(/\s*\(ex\.[^)]+\)/gi, "");
  s = s.replace(/\s+/g, " ").trim();
  return s
    .toLowerCase()
    .split(" ")
    .map((w) => {
      if (!w) return w;
      if (/^\d+\*?$/.test(w) || w === "bb" || w === "ao" || w === "hb" || w === "fb" || w === "ai") {
        return w.toUpperCase();
      }
      if (["q09", "j", "a"].includes(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ")
    .replace(/\bBb\b/g, "BB")
    .replace(/\bAo\b/g, "AO");
}

function placeFromHotel(h: any, raw: string): string {
  if (h && h.destination) {
    if (h.destination === "ko_samet") return "Ко Самет";
    if (h.destination === "ko_chang") return "Ко Чанг";
    if (h.destination === "bangkok") return "Бангкок";
    if (h.destination === "pattaya") return "Паттайя";
    if (h.destination === "ko_larn") return "Ко Лан";
  }
  const u = (raw || "").toUpperCase();
  if (/SAMED|SAMET/.test(u)) return "Ко Самет";
  if (/CHANG|ЧАНГ/.test(u)) return "Ко Чанг";
  if (/BANGKOK|БАНГКОК/.test(u)) return "Бангкок";
  if (/PATTAYA|JOMTIEN|ПАТТАЙ|ДЖОМТЬЕН|QUARTER|PALETTE/.test(u)) return "Паттайя";
  return "";
}

export function packageKind(pack: any): TourView["kind"] {
  const blob = ((pack && (pack.name_ru || "")) + " " + (pack.route || "")).toLowerCase();
  const id = String((pack && pack.id_price) || "");
  if (id === "121118355625" || /самет|samet/.test(blob)) return "samet";
  if (id === "121118103587" || /чанг|chang/.test(blob)) return "chang";
  if (id === "121129474662" || /бангкок\s*[-–—]\s*паттай/.test(blob) || /bangkok\s*-\s*pattaya/.test(blob)) {
    return "bkk_pattaya";
  }
  if (id === "121129438237" || /тур в паттай/.test(blob)) return "pattaya";
  return "other";
}

export function kindLabel(kind: TourView["kind"]): string {
  if (kind === "samet") return "С Ко Саметом";
  if (kind === "chang") return "С Ко Чангом";
  if (kind === "bkk_pattaya") return "Бангкок и Паттайя";
  if (kind === "pattaya") return "Паттайя";
  return "Другой маршрут";
}

function titlePlace(kind: TourView["kind"]): string {
  if (kind === "samet") return "Бангкок — Самет — Паттайя";
  if (kind === "chang") return "Паттайя — Ко Чанг — Бангкок";
  if (kind === "bkk_pattaya") return "Бангкок и Паттайя";
  if (kind === "pattaya") return "Паттайя";
  return "Таиланд";
}

function googleRating(hotel: any, ratingById: Map<string, any>) {
  if (!hotel) return null;
  const rec = ratingById.get(hotel.id);
  if (rec && rec.rating != null && (!rec.rating_source || /google/i.test(rec.rating_source))) {
    return {
      score: rec.rating,
      scale: 5,
      reviews: rec.reviews,
      platform: rec.rating_source || "Google",
    };
  }
  const also = hotel.rating && hotel.rating.also;
  if (also && also.score != null && also.platform && /google/i.test(also.platform)) {
    return {
      score: also.score,
      scale: also.scale || 5,
      reviews: also.reviews_count,
      platform: "Google",
    };
  }
  return null;
}

function lookupHotel(raw: string, hotels: any[], byBgId: Map<string, any>): any | null {
  const idMatch = String(raw || "").trim().match(/^(\d{8,})$/);
  if (idMatch) return byBgId.get(idMatch[1]) || null;
  return matchTourHotel(hotels, raw);
}

export function parseStaySegments(
  split: string | null | undefined,
  hotels: any[],
  byBgId: Map<string, any>,
  ratingById: Map<string, any>,
  kind?: TourView["kind"],
): StayStep[] {
  if (!split) return [];
  return String(split)
    .split(/\s+\+\s+/)
    .map((part) => {
      const m = part.trim().match(/^(.*?)(?:\s+(\d+)\s*н)?$/);
      const raw = ((m && m[1]) || part).trim();
      const nights = m && m[2] ? Number(m[2]) : null;
      const unresolvedId = /^\d{8,}$/.test(raw);
      const hotel = lookupHotel(raw, hotels, byBgId);
      let hotelName = hotel ? hotel.name + (hotel.stars ? " " + hotel.stars + "*" : "") : prettyHotelName(raw);
      let unresolved = false;
      let place = placeFromHotel(hotel, raw);
      if (!hotelName || unresolvedId) {
        unresolved = !hotel;
        if (!hotel) {
          if (kind === "chang" && !place) place = "Ко Чанг";
          hotelName = place ? "Отель, " + place : "Отель";
        }
      }
      return {
        place: place || "Таиланд",
        nights,
        hotelName,
        hotelId: hotel ? hotel.id : undefined,
        href: hotel ? hotelHref(hotel.id) : undefined,
        stars: hotel ? hotel.stars : null,
        rating: googleRating(hotel, ratingById),
        unresolved,
      } as StayStep;
    })
    .filter((s) => s.hotelName || s.place);
}

function seatsLabel(quota: string | number | null | undefined): string | undefined {
  if (quota == null || quota === "") return undefined;
  const n = Number(quota);
  if (Number.isNaN(n)) return undefined;
  if (n === 0) return "В момент проверки свободных мест не было";
  if (n === 1) return "Есть места (1)";
  return "Есть места (" + n + ")";
}

function buildProsConsFull(opts: {
  kind: TourView["kind"];
  in_window: boolean;
  preferred: boolean;
  departure_date: string;
  moscow_back: string;
  nights: number;
  meals: string;
  baggage: boolean;
  quota?: string | number | null;
  steps: StayStep[];
}): { pros: string[]; cons: string[] } {
  const pros: string[] = [];
  const cons: string[] = [];
  if (opts.in_window) pros.push("Возврат " + formatRuDay(opts.moscow_back) + " — в нужные даты");
  else if (opts.moscow_back) cons.push("Возврат " + formatRuDay(opts.moscow_back) + " — не 21 и не 22 февраля");

  if (opts.preferred) pros.push("Вылет 6 февраля — как планировали");
  else if (opts.departure_date === "05.02.2027") cons.push("Вылет 5 февраля, на день раньше");
  else if (opts.departure_date === "07.02.2027") cons.push("Вылет 7 февраля, на день позже");

  if (opts.nights === 15 && opts.in_window) {
    /* length is already in the title; no need to repeat as a plus unless contrasting */
  } else if (opts.nights < 15 && opts.in_window) {
    cons.push(opts.nights + " ночей, не 15");
  } else if (opts.nights > 15 && opts.in_window) {
    pros.push(opts.nights + " ночей");
  }

  const sametNights = opts.steps
    .filter((s) => s.place === "Ко Самет")
    .reduce((a, s) => a + (s.nights || 0), 0);
  if (opts.kind === "samet" || sametNights > 0) {
    pros.push("В туре уже есть Ко Самет");
    if (sametNights > 0 && sametNights < 7) {
      cons.push("На Самете только " + sametNights + (sametNights === 1 ? " ночь" : sametNights < 5 ? " ночи" : " ночей") + ", не большая часть отпуска");
    }
  } else if (opts.kind === "chang") {
    cons.push("Вместо Ко Самета здесь Ко Чанг — это запасной вариант");
  } else {
    cons.push("Ко Самет в тур не входит — добираться самим");
  }

  if (/завтрак/i.test(opts.meals)) pros.push("Завтраки входят");
  else if (/без питания/i.test(opts.meals)) cons.push("Без питания");

  if (opts.baggage === false) cons.push("Без багажа");

  const n = opts.quota == null || opts.quota === "" ? NaN : Number(opts.quota);
  if (!Number.isNaN(n) && n === 0) cons.push("В момент проверки свободных мест не было");

  return { pros, cons };
}

export function overlayLatestPrice(pack: any, hist: any): any {
  const series = findTourSeries(hist, pack);
  if (!series) {
    return { ...pack, from_history: false, series: null, price_checked_at: pack.checked_at };
  }
  const last = (series.points || []).length ? series.points[series.points.length - 1] : null;
  const price = last && last.price_for_two_rub != null ? last.price_for_two_rub : pack.price_for_two_rub;
  const rawHotel = last && last.hotel;
  const looksLikeLeadingId = rawHotel && /^\d{8,}/.test(String(rawHotel).trim());
  const ch = pack.cheapest || {};
  let split = ch.split || ch.hotel_name;
  if (rawHotel && !looksLikeLeadingId) split = rawHotel;
  else if (rawHotel && looksLikeLeadingId) split = rawHotel; // keep, parser hides the id
  return {
    ...pack,
    price_for_two_rub: price,
    cheapest: {
      ...ch,
      price_rub_2adt: price,
      split,
      hotel_name: looksLikeLeadingId ? ch.hotel_name : last && last.hotel ? last.hotel : ch.hotel_name,
      room: (last && last.room) || ch.room,
      quota: last && last.quota != null ? last.quota : ch.quota,
    },
    source: (last && last.source) || pack.source,
    checked_at: series.last_checked_at || (last && (last.at || last.checked_at)) || pack.checked_at,
    from_history: true,
    series,
  };
}

export function viewFromPackage(
  pack: any,
  ctx: { hotels: any[]; bgItems?: any[]; ratingHotels?: any[]; hist?: any },
): TourView {
  const over = ctx.hist ? overlayLatestPrice(pack, ctx.hist) : { ...pack, from_history: false, series: findTourSeries(ctx.hist, pack) };
  const kind = packageKind(over);
  const ch = over.cheapest || {};
  const hotels = ctx.hotels || [];
  const byBgId = new Map<string, any>();
  (ctx.bgItems || []).forEach((b: any) => {
    if (b && b.bg_id) byBgId.set(String(b.bg_id), hotels.find((h) => h.id === b.id) || b);
  });
  const ratingById = new Map<string, any>();
  (ctx.ratingHotels || []).forEach((r: any) => {
    if (r && r.id) ratingById.set(r.id, r);
  });
  const split = ch.split || ch.hotel_name || "";
  const steps = parseStaySegments(split, hotels, byBgId, ratingById, kind);
  const meals = plainMeals(ch.room);
  const preferred = over.departure_date === "06.02.2027" && Number(over.nights) === 15;
  const title =
    titlePlace(kind) + ", " + over.nights + " " + nightsWord(over.nights) + ", вылет " + formatRuDay(over.departure_date);
  const route_line = steps
    .map((s) => s.place + (s.nights != null ? " (" + s.nights + " " + nightsWord(s.nights) + ")" : ""))
    .filter((x, i, a) => a.indexOf(x) === i || true)
    .join(" → ");
  const included: IncludeItem[] = [
    {
      key: "flight",
      label: "Перелёт",
      ok: over.included && over.included.flight != null ? !!over.included.flight : true,
      note: (over.airline || (over.included && over.included.airline) || "Аэрофлот") + (over.baggage !== false ? ", багаж" : ", без багажа"),
    },
    { key: "hotel", label: "Отель", ok: true },
    { key: "transfer", label: "Трансфер", ok: over.transfer !== false },
    { key: "insurance", label: "Страховка", ok: over.insurance !== false },
    {
      key: "meals",
      label: "Питание",
      ok: /завтрак|пансион|всё включено/i.test(meals),
      note: meals,
    },
  ];
  const { pros, cons } = buildProsConsFull({
    kind,
    in_window: !!over.in_window_21_22,
    preferred,
    departure_date: over.departure_date,
    moscow_back: over.moscow_back,
    nights: Number(over.nights),
    meals,
    baggage: over.baggage !== false,
    quota: ch.quota,
    steps,
  });
  const official_samet = kind === "samet" && preferred && !!over.in_window_21_22;
  const recommended = kind === "pattaya" && preferred && !!over.in_window_21_22 && over.baggage !== false;
  const backup = kind === "chang";
  const badges: TourView["badges"] = [];
  if (recommended) badges.push({ text: "под ваш маршрут", tone: "gold" });
  if (official_samet) badges.push({ text: "готовое комбо с Саметом", tone: "sea" });
  if (backup && preferred && over.in_window_21_22) badges.push({ text: "запасной вариант", tone: "neutral" });
  if (over.in_window_21_22) badges.push({ text: "обратно 21 или 22 февраля", tone: "leaf" });
  else badges.push({ text: "другие даты возврата", tone: "warn" });

  return {
    key: [over.id_price, over.departure_date, over.nights, over.baggage === false ? "nobag" : "bag"].join("-"),
    kind,
    kindLabel: kindLabel(kind),
    title,
    departure_date: over.departure_date,
    departure_label: formatRuDay(over.departure_date),
    moscow_back: over.moscow_back,
    back_label: formatRuDay(over.moscow_back),
    nights: Number(over.nights),
    in_window: !!over.in_window_21_22,
    preferred,
    baggage: over.baggage !== false,
    price_for_two_rub: Number(over.price_for_two_rub),
    meals,
    room: ch.room,
    quota: ch.quota,
    seats_label: seatsLabel(ch.quota),
    steps,
    route_line,
    included,
    pros,
    cons,
    source: over.source,
    source_label: sourceLabel(over.source) || "bgoperator.ru",
    checked_at: over.checked_at,
    checked_label: formatCheckLabel(over.checked_at),
    from_history: !!over.from_history,
    series: over.series,
    badges,
    recommended,
    official_samet,
    backup,
    airline: over.airline || (over.included && over.included.airline) || "Аэрофлот",
  };
}

function checkDay(v: TourView): string {
  const raw = String(v.checked_at || "");
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + "-" + iso[2] + "-" + iso[3];
  const dmy = raw.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (dmy) return dmy[3] + "-" + dmy[2] + "-" + dmy[1];
  return "";
}

export function plainMeals(room?: string | null): string {
  return mealsFromRoom(room).replace(/\s*\((AO|BB|HB|FB|AI|RO|UAI)\)/gi, "");
}

export function plainWhy(text?: string | null): string {
  if (!text) return "";
  return String(text)
    .replace(/,?\s*квота\s*\d+/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,])/g, "$1")
    .trim();
}

export function nightsWord(n: number): string {
  const abs = Math.abs(n) % 100;
  const d = abs % 10;
  if (abs > 10 && abs < 20) return "ночей";
  if (d === 1) return "ночь";
  if (d >= 2 && d <= 4) return "ночи";
  return "ночей";
}

export function buildTourViews(
  packages: any[],
  ctx: { hotels: any[]; bgItems?: any[]; ratingHotels?: any[]; hist?: any; onlyBaggage?: boolean },
): TourView[] {
  const list = ctx.onlyBaggage === false ? packages || [] : bagPackages(packages);
  const views = list.map((p) => viewFromPackage(p, ctx));
  const windowed = views.filter((v) => v.in_window && v.baggage);
  const tracked = windowed.filter((v) => v.from_history);
  const latest = tracked.map(checkDay).filter(Boolean).sort().slice(-1)[0];
  const pool = latest ? tracked.filter((v) => checkDay(v) === latest) : windowed;
  let min = Infinity;
  pool.forEach((v) => {
    if (v.price_for_two_rub < min) min = v.price_for_two_rub;
  });
  views.forEach((v) => {
    if (pool.includes(v) && v.price_for_two_rub === min) {
      v.cheapest_in_window = true;
      if (!v.badges.some((b) => b.text === "самый дешёвый")) {
        v.badges.unshift({ text: "самый дешёвый", tone: "gold" });
      }
    }
  });
  return views;
}

export function featuredTours(views: TourView[]): TourView[] {
  const pick = (pred: (v: TourView) => boolean) => views.find(pred);
  const out: TourView[] = [];
  const rec = pick((v) => !!v.recommended);
  const samet = pick((v) => !!v.official_samet);
  const cheap = pick((v) => !!v.cheapest_in_window);
  [rec, samet, cheap].forEach((v) => {
    if (v && !out.some((x) => x.key === v.key)) out.push(v);
  });
  return out;
}

/** Обновить цену тура в сценарии бюджета, если есть более свежая съёмка. Итог = новая цена тура + уже посчитанные доплаты. */
export function overlayScenario(item: any, hist: any): any {
  if (!item || !item.tour) return item;
  const packLike = {
    id_price: item.tour.id_price,
    departure_date: item.tour.departure_date || (String(item.tour.label || "").match(/(\d{2}\.\d{2}\.\d{4})/) || [])[1],
    nights: item.tour.nights || Number((String(item.tour.label || "").match(/(\d+)\s*ноч/) || [])[1]),
    cheapest: {
      split: item.tour.split,
      hotel_name: item.tour.hotel,
      room: item.tour.room,
      quota: item.tour.quota,
    },
    price_for_two_rub: item.tour.price_for_two_rub,
    source: item.tour.source,
    checked_at: item.tour.checked_at,
  };
  // nights/departure may be only in the label
  if (!packLike.nights || !packLike.departure_date) {
    const lab = String(item.tour.label || "");
    const d = lab.match(/вылет\s+(\d{2}\.\d{2}\.\d{4})/i);
    const n = lab.match(/(\d+)\s*ноч/i);
    if (d) packLike.departure_date = d[1];
    if (n) packLike.nights = Number(n[1]);
  }
  const over = overlayLatestPrice(packLike, hist);
  const oldPrice = item.tour.price_for_two_rub;
  const newPrice = over.price_for_two_rub;
  const extras = item.extras || [];
  const extrasMin = extras.reduce((a: number, e: any) => a + (e.rub != null ? e.rub : e.rub_min != null ? e.rub_min : 0), 0);
  const extrasMax = extras.reduce((a: number, e: any) => a + (e.rub != null ? e.rub : e.rub_max != null ? e.rub_max : 0), 0);
  const hasExtras = extras.some((e: any) => e.rub != null || e.rub_min != null);
  const next = {
    ...item,
    tour: {
      ...item.tour,
      price_for_two_rub: newPrice,
      split: over.cheapest.split || item.tour.split,
      room: over.cheapest.room || item.tour.room,
      quota: over.cheapest.quota != null ? over.cheapest.quota : item.tour.quota,
      source: over.source || item.tour.source,
      checked_at: over.checked_at || item.tour.checked_at,
      from_history: over.from_history,
    },
  };
  if (hasExtras && newPrice != null) {
    const min = newPrice + extrasMin;
    const max = newPrice + extrasMax;
    if (item.total_known_rub != null && min === max) {
      next.total_known_rub = min;
    } else if (item.total_known_rub_min != null || item.total_known_rub != null) {
      next.total_known_rub = undefined;
      next.total_known_rub_min = min;
      next.total_known_rub_max = max;
    }
    if (next.total_note && oldPrice != null && oldPrice !== newPrice) {
      next.total_note =
        "Тур " +
        money(newPrice) +
        " (последняя проверка" +
        (next.tour.checked_at ? ": " + formatCheckLabel(next.tour.checked_at) : "") +
        ")" +
        (extras.length ? " плюс доплаты, как в расчёте ниже." : ".");
    }
  }
  return next;
}

export function enrichHeroItem(it: any, views: TourView[], hist: any): any {
  const src = String(it.source || "");
  const idm = src.match(/id_price=(\d+)/);
  const dm = src.match(/data=(\d{2}\.\d{2}\.\d{4})/);
  const nm = src.match(/f7=(\d+)/);
  const id_price = idm && idm[1];
  const departure_date = (dm && dm[1]) || it.departure_date;
  const nights = nm ? Number(nm[1]) : it.nights;
  const match = views.find(
    (v) =>
      v.departure_date === departure_date &&
      v.nights === nights &&
      (!id_price || v.key.startsWith(id_price + "-")),
  );
  if (match) {
    return {
      ...it,
      title: match.title,
      price_for_two_rub: match.price_for_two_rub,
      split: match.route_line,
      steps: match.steps,
      included: match.included,
      meals: match.meals,
      seats_label: match.seats_label,
      source: match.source || it.source,
      checked_at: match.checked_label || formatCheckLabel(it.checked_at),
      badges: match.badges,
      kindLabel: match.kindLabel,
      departure_label: match.departure_label,
      back_label: match.back_label,
      recommended: match.recommended,
      official_samet: match.official_samet,
      cheapest_in_window: match.cheapest_in_window,
      href_hotel: (match.steps.find((s) => s.href) || {}).href || it.href_hotel,
      why: plainWhy(it.why),
      view: match,
    };
  }
  const over = overlayLatestPrice(
    {
      id_price,
      departure_date,
      nights,
      price_for_two_rub: it.price_for_two_rub,
      cheapest: { split: it.split, room: it.room, quota: it.quota },
      source: it.source,
      checked_at: it.checked_at,
      in_window_21_22: true,
      name_ru: it.title,
    },
    hist,
  );
  return {
    ...it,
    price_for_two_rub: over.price_for_two_rub,
    checked_at: formatCheckLabel(over.checked_at || it.checked_at),
    source: over.source || it.source,
    why: plainWhy(it.why),
  };
}
