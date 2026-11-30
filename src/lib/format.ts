export const CHECK = "проверка 30.11.2026";
export const HISTORY_NOTE =
  "История копится с 30.11.2026 (Europe/Moscow). Проверка примерно раз в два дня: новая точка на графике появляется, только если цена изменилась.";

export const PLACE_RU: Record<string, string> = {
  pattaya: "Паттайя / Джомтьен",
  ko_larn: "Ко Лан",
  ko_samet: "Ко Самет",
  ko_chang: "Ко Чанг",
  bangkok: "Бангкок",
};

export const PLACE_PIERS: Record<string, string[]> = {
  pattaya: ["bali_hai_pier"],
  ko_larn: ["bali_hai_pier", "na_ban_pier", "tawaen_pier"],
  ko_samet: ["ban_phe_pier", "nuan_thip_ban_phe", "na_dan_pier", "nuanthip_wongduan"],
  ko_chang: ["ao_thammachat_pier", "ao_sapparot_pier", "centrepoint_pier"],
  bangkok: ["suvarnabhumi", "ekkamai_bus"],
};

export const PLACE_INTRO: Record<string, { how: string; beaches: string; h1: string; bio: string }> = {
  pattaya: {
    h1: "Паттайя",
    bio: "База поездки: сюда везёт трансфер тура, отсюда день на Ко Лан, отсюда же удобно ехать к пирсу Ban Phe на Самет.",
    how: "Трансфер из Суварнабхуми обычно входит в тур BG. Самостоятельно: автобус/ван Roong Reuang с аэропорта (цены на странице трансферов) или такси. Ко Лан — с пирса Bali Hai, около 45 минут.",
    beaches: "Пляж и набережная длинные; для спокойного дня чаще едут на Ко Лан, а не остаются на городском пляже. Отдельные «лучшие пляжи Паттайи» в этом проходе отдельным источником не собирали.",
  },
  ko_larn: {
    h1: "Ко Лан",
    bio: "Близкий остров напротив Паттайи. На день — достаточно. Ночевать не обязательно.",
    how: "Паром с пирса Bali Hai (Паттайя) около 40 ฿ с человека в одну сторону, порядка 45 минут. Это дневная поездка: утром туда, вечером обратно в отель тура.",
    beaches: "На острове несколько пляжей (Tawaen и другие бухты). Точные «лучшие» в этом проходе отдельным рейтингом не фиксировали — смотрите актуальные описания на месте и в свежих отзывах.",
  },
  ko_samet: {
    h1: "Ко Самет",
    bio: "До него от Паттайи около двух часов: машина или ван до Ban Phe и паром. Ночь или несколько ночей имеют смысл.",
    how: "Из Паттайи прямого парома нет: сначала около часа до пирса Ban Phe, затем паром до Na Dan (около 40 минут, 50–70 ฿). Из Бангкока — автобус+катамаран Boonsiri или другие рейсы, см. трансферы.",
    beaches: "Остров в нацпарке: у взрослых иностранцев сбор 200 ฿ наличными после высадки. Бухт много; конкретной «обязательной» в этом проходе не назначали.",
  },
  ko_chang: {
    h1: "Ко Чанг",
    bio: "В этом маршруте острова нет — запасной вариант, если комбо с Чангом всё же понадобится.",
    how: "Официальное комбо BG «Паттайя — Ко Чанг — Бангкок». От Самета прямого парома нет.",
    beaches: "Западное побережье — основная курортная полоса.",
  },
};

export const PLACE_COLOR: Record<string, string> = {
  pattaya: "#2c6b3c",
  ko_larn: "#3d6b8a",
  ko_samet: "#b8860b",
  ko_chang: "#8a3d5c",
  bangkok: "#5c645c",
};

export const KIND_COLOR: Record<string, string> = {
  pier: "#1f4e79",
  airport: "#333333",
  bus_station: "#6a4c2a",
  beach: "#c4a35a",
  convenience: "#2f6f6f",
};

export const PLACE_NEARBY: Record<string, string[]> = {
  ko_samet: [
    "sai_kaew_beach",
    "ao_phai_beach",
    "ao_wong_deuan_beach",
    "ao_prao_beach",
    "seven_eleven_sai_kaew",
    "seven_eleven_na_dan",
    "na_dan_pier",
    "nuanthip_wongduan",
  ],
};

export function money(n: number | string | null | undefined): string {
  if (n == null || n === "" || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("ru-RU") + " ₽";
}

export function formatAt(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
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

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function hotelSlug(id: string): string {
  return String(id || "").replace(/_/g, "-");
}
export function hotelHref(id: string): string {
  return "/hotels/" + hotelSlug(id);
}

export function placeTitle(dest?: string, area?: string): string {
  const base = PLACE_RU[dest || ""] || dest || "";
  if (area && dest === "pattaya") {
    return area === "Джомтьен" ? "Паттайя / Джомтьен" : "Паттайя" + (area ? " · " + area : "");
  }
  return area ? base + " · " + area : base;
}

export function sourceLabel(href?: string | null): string {
  if (!href) return "";
  try {
    const u = new URL(href);
    const host = u.hostname.replace(/^www\./, "");
    if (host.includes("bgoperator")) return "bgoperator.ru";
    if (host.includes("booking.com")) return "Booking.com";
    if (host.includes("agoda")) return "Agoda";
    if (host.includes("tripadvisor")) return "Tripadvisor";
    if (host.includes("google.")) return "Google";
    if (host.includes("openstreetmap") || host.includes("nominatim")) return "OpenStreetMap";
    if (host.includes("photon.komoot")) return "OpenStreetMap";
    if (host.includes("cbr.ru")) return "cbr.ru";
    return host;
  } catch {
    return "источник";
  }
}

export function beachWords(d?: { meters?: number; label?: string; method?: string; beachfront?: boolean } | null): { short: string; detail: string } {
  if (!d) return { short: "", detail: "" };
  if (d.beachfront) return { short: d.label || "у пляжа", detail: d.method || "" };
  if (d.meters == null) {
    if (d.label && d.label !== "нет данных") return { short: d.label, detail: d.method || "" };
    return { short: "", detail: "" };
  }
  const m = d.meters;
  let short: string;
  if (m <= 50) short = "у пляжа";
  else if (m <= 200) short = "близко к пляжу";
  else if (m <= 700) short = "до пляжа пешком";
  else if (m <= 1500) short = "до пляжа дальше пешком";
  else short = "до пляжа далеко";
  return { short: short + " (" + (d.label || m + " м") + ")", detail: d.method || "" };
}

export function mealsFromRoom(room?: string | null): string {
  const u = String(room || "").toUpperCase();
  if (!u) return "питание: нет данных";
  if (/\bAO\b/.test(u) || /\bRO\b/.test(u)) return "без питания (AO)";
  if (/\bBB\b/.test(u)) return "завтраки (BB)";
  if (/\bHB\b/.test(u)) return "полупансион (HB)";
  if (/\bFB\b/.test(u)) return "полный пансион (FB)";
  if (/\bAI\b/.test(u) || /ALL\s*INCLUSIVE/.test(u)) return "всё включено (AI)";
  return "питание: как в тарифе «" + room + "»";
}

export function nightRub(h: any): number | null {
  const p = (h && h.price) || h || {};
  if (p.per_night_rub != null) return p.per_night_rub;
  if (p.per_night_rub_converted != null) return p.per_night_rub_converted;
  if (h.price_per_night_rub != null) return h.price_per_night_rub;
  if (h.price_per_night_rub_converted != null) return h.price_per_night_rub_converted;
  return null;
}

export function fmtRating(h: any): string {
  const r = h.rating;
  if (!r || r.score == null) return "нет данных";
  const cnt = r.reviews_count != null ? r.reviews_count + " отзывов" : "";
  const plat = r.platform ? " (" + r.platform + ")" : "";
  return r.score + "/" + (r.scale || 10) + (cnt ? " · " + cnt : "") + plat;
}

export function normHotelName(s?: string | null): string {
  return String(s || "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/\s+\d\s*\*/g, "")
    .trim();
}

export function matchTourHotel(list: any[], rawName?: string | null): any | null {
  const n = normHotelName(rawName);
  if (!n) return null;
  return (
    list.find((h) => {
      const aliases = [h.name].concat(h.name_aliases || []).map(normHotelName);
      return aliases.some((a) => a && (n === a || n.indexOf(a) !== -1 || a.indexOf(n) !== -1));
    }) || null
  );
}

export function toursForHotel(packages: any[], hotel: any): any[] {
  const aliases = [hotel.name].concat(hotel.name_aliases || []).map(normHotelName).filter(Boolean);
  return (packages || []).filter((p) => {
    const ch = p.cheapest || {};
    const blob = normHotelName((ch.split || "") + " " + (ch.hotel_name || ""));
    return aliases.some((a: string) => blob.indexOf(a) !== -1);
  });
}

export function bagPackages(list: any[]): any[] {
  return (list || []).filter((p) => p.baggage !== false);
}


export const MEAL_RU: Record<string, string> = {
  AO: "без питания",
  BB: "завтраки",
  HB: "полупансион",
  FB: "полный пансион",
  AI: "всё включено",
  UAI: "ультра всё включено",
};

export function mergeHotels(curated: any[], catalog: any): any[] {
  const items: any[] = (catalog && catalog.items) || [];
  const byId = new Map<string, any>();
  (curated || []).forEach((h) => byId.set(h.id, { ...h }));
  items.forEach((b) => {
    if (b.existing && byId.has(b.id)) {
      const h = byId.get(b.id);
      h.bg_id = b.bg_id;
      h.is_tour_hotel = true;
      if (h.stars == null) h.stars = b.stars;
      h.min_offer = b.min_offer;
      h.bg_offers = b.offers;
      h.meals = b.meals;
    } else if (!b.existing && !byId.has(b.id)) {
      byId.set(b.id, {
        id: b.id,
        name: b.name,
        destination: b.destination,
        area: b.area,
        stars: b.stars,
        is_tour_hotel: true,
        bg_id: b.bg_id,
        bg_name: b.bg_name,
        meals: b.meals,
        min_offer: b.min_offer,
        bg_offers: b.offers,
        source_only: "bg",
        checked_at: b.checked_at,
      });
    }
  });
  return Array.from(byId.values());
}

export function hotelList(data: any): any[] {
  if (!data) return [];
  if (Array.isArray(data.items) && data.items.length) return data.items;
  const out: any[] = [];
  const grouped = data.hotels || {};
  Object.keys(grouped).forEach((k) => (grouped[k] || []).forEach((h: any) => out.push(h)));
  return out;
}

export function findTourSeries(hist: any, pack: any): any | null {
  const list = (hist && hist.series) || [];
  if (!pack) return null;
  return (
    list.find(
      (s: any) =>
        String(s.id_price) === String(pack.id_price) &&
        s.departure_date === pack.departure_date &&
        Number(s.nights) === Number(pack.nights),
    ) || null
  );
}

export function findHotelSeries(hist: any, hotelId: string): any | null {
  const list = (hist && hist.series) || [];
  return list.find((s: any) => s.hotel_id === hotelId || s.id === hotelId) || null;
}

export function pointValue(p: any, key?: string): number | null {
  if (!p) return null;
  if (key && p[key] != null) return Number(p[key]);
  if (p.price_for_two_rub != null) return Number(p.price_for_two_rub);
  if (p.price_per_night_rub != null) return Number(p.price_per_night_rub);
  return null;
}

export function priceDelta(points: any[], key?: string): { text: string; cls: string; diff: number | null } {
  const pts = (points || []).filter((p) => p.at && pointValue(p, key) != null);
  if (pts.length < 2) {
    return {
      text: "изменение с прошлой проверки: пока не с чем сравнить (первая точка 30.11.2026)",
      cls: "delta-none",
      diff: null,
    };
  }
  const last = pointValue(pts[pts.length - 1], key)!;
  const prev = pointValue(pts[pts.length - 2], key)!;
  const d = last - prev;
  const sign = d > 0 ? "+" : "";
  const word = d > 0 ? "дороже" : d < 0 ? "дешевле" : "без изменений";
  return {
    text: "с прошлой проверки: " + (d === 0 ? "без изменений" : sign + money(d) + " (" + word + ")"),
    cls: d > 0 ? "delta-up" : d < 0 ? "delta-down" : "delta-none",
    diff: d,
  };
}

export function sortHotels(list: any[], sort: string): any[] {
  const copy = list.slice();
  const keyFns: Record<string, (h: any) => number> = {
    top: (h) => (h.top_score && h.top_score.value) || -1,
    rating: (h) => {
      const r = h.rating;
      if (!r || r.score == null) return -1;
      return r.score * (10 / (r.scale || 10));
    },
    location: (h) => (h.location_score && h.location_score.value) || -1,
    price: (h) => {
      const n = nightRub(h);
      return n == null ? Infinity : n;
    },
  };
  const fn = keyFns[sort] || keyFns.rating;
  copy.sort((a, b) => {
    const va = fn(a),
      vb = fn(b);
    if (sort === "price") return va - vb;
    return vb - va;
  });
  return copy;
}

export function haversine(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371000;
  const toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(bLat - aLat),
    dLon = toR(bLon - aLon);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(toR(aLat)) * Math.cos(toR(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function fmtMeters(m?: number | null): string {
  if (m == null || Number.isNaN(m)) return "нет данных";
  if (m < 1000) return Math.round(m) + " м";
  return (m / 1000).toFixed(m >= 10000 ? 0 : 1).replace(".", ",") + " км";
}

export function nearestPier(lat: number, lon: number, places: any[]): { place: any; meters: number } | null {
  const piers = (places || []).filter(
    (p) => p.kind === "pier" && typeof p.lat === "number" && typeof p.lon === "number",
  );
  let best: { place: any; meters: number } | null = null;
  piers.forEach((p) => {
    const m = haversine(lat, lon, p.lat, p.lon);
    if (!best || m < best.meters) best = { place: p, meters: m };
  });
  return best;
}

export function googleLink(lat: number, lon: number): string {
  return "https://www.google.com/maps?q=" + lat + "," + lon;
}
export function yandexLink(lat: number, lon: number): string {
  return "https://yandex.ru/maps/?ll=" + lon + "," + lat + "&z=16&pt=" + lon + "," + lat + "&l=map";
}

export const PHOTOS = {
  tawaen: {
    src: "/images/tawaen-beach.jpg",
    alt: "Пляж Tawaen на острове Ко Лан, Таиланд",
    credit: "Supanut Arunoprayote",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Tawaen_Beach,_Ko_Lan.jpg",
  },
  jomtien: {
    src: "/images/jomtien-koh-larn.jpg",
    alt: "Остров Ко Лан с пляжа Джомтьен, Паттайя",
    credit: "Don Ramey Logan",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Koh_Larn_island_from_Jomtien_Beach_Thailand_by_Don_Ramey_Logan.jpg",
  },
  samet: {
    src: "/images/ko-samet-beach.jpg",
    alt: "Пляж на острове Ко Самет, Таиланд",
    credit: "Ken Eckert",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Ko_Samet_Beach,_Thailand.jpg",
  },
};

export function uniqueSources(...urls: (string | undefined | null)[]): string[] {
  const out: string[] = [];
  urls.forEach((u) => {
    if (u && out.indexOf(u) === -1) out.push(u);
  });
  return out;
}
