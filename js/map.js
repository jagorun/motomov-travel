/* Карта Leaflet + OSM. Маркеры только с реальными координатами из places.json / hotels.json. */
(function (global) {
  "use strict";
  const DEST_COLOR = {
    pattaya: "#2c6b3c",
    ko_larn: "#3d6b8a",
    ko_samet: "#b8860b",
    ko_chang: "#8a3d5c",
    bangkok: "#5c645c"
  };
  const KIND_COLOR = {
    pier: "#1f4e79",
    airport: "#333",
    bus_station: "#6a4c2a"
  };
  const DEST_RU = {
    pattaya: "Паттайя / Джомтьен",
    ko_larn: "Ко Лан",
    ko_samet: "Ко Самет",
    ko_chang: "Ко Чанг",
    bangkok: "Бангкок"
  };
  const R = 6371000;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function haversine(aLat, aLon, bLat, bLon) {
    const toR = (d) => d * Math.PI / 180;
    const dLat = toR(bLat - aLat), dLon = toR(bLon - aLon);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(toR(aLat)) * Math.cos(toR(bLat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function fmtMeters(m) {
    if (m == null || Number.isNaN(m)) return "нет данных";
    if (m < 1000) return Math.round(m) + " м";
    return (m / 1000).toFixed(m >= 10000 ? 0 : 1).replace(".", ",") + " км";
  }
  function googleLink(lat, lon) {
    return "https://www.google.com/maps?q=" + lat + "," + lon;
  }
  function yandexLink(lat, lon) {
    return "https://yandex.ru/maps/?ll=" + lon + "," + lat + "&z=16&pt=" + lon + "," + lat + "&l=map";
  }
  function mapButtons(lat, lon) {
    return `<p class="map-btns">
      <a class="ghost-btn" href="${esc(googleLink(lat, lon))}" target="_blank" rel="noopener noreferrer">Открыть в Google Maps</a>
      <a class="ghost-btn" href="${esc(yandexLink(lat, lon))}" target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах</a>
    </p>`;
  }
  function coordsOf(obj) {
    if (!obj) return null;
    const c = obj.coordinates || obj;
    if (c && typeof c.lat === "number" && typeof c.lon === "number") return c;
    if (typeof obj.lat === "number" && typeof obj.lon === "number") return obj;
    return null;
  }
  function nearestPier(lat, lon, places) {
    const piers = (places || []).filter((p) => p.kind === "pier" && typeof p.lat === "number" && typeof p.lon === "number");
    let best = null;
    piers.forEach((p) => {
      const m = haversine(lat, lon, p.lat, p.lon);
      if (!best || m < best.meters) best = { place: p, meters: m };
    });
    return best;
  }

  function popupHtml(title, lines, lat, lon, extra) {
    return `<div class="map-popup"><strong>${esc(title)}</strong>
      ${lines.map((l) => `<p>${l}</p>`).join("")}
      ${extra || ""}
      <p class="muted tip">Координаты ${lat.toFixed(7)}, ${lon.toFixed(7)}</p>
      ${mapButtons(lat, lon)}
    </div>`;
  }

  function addCircle(map, lat, lon, color, radius, title, html) {
    const m = L.circleMarker([lat, lon], {
      radius: radius || 8,
      color: "#fffcf6",
      weight: 1.5,
      fillColor: color,
      fillOpacity: 0.92
    }).addTo(map);
    m.bindPopup(html, { maxWidth: 280 });
    m.bindTooltip(title, { direction: "top", offset: [0, -8] });
    return m;
  }

  function init(el, opts) {
    opts = opts || {};
    if (!el) return null;
    if (typeof L === "undefined") {
      el.innerHTML = `<p class="empty">Не удалось загрузить Leaflet. Обновите страницу.</p>`;
      return null;
    }
    if (el._leaflet) {
      try { el._leaflet.remove(); } catch (e) {}
      el._leaflet = null;
    }
    const places = (opts.places || []).filter((p) => typeof p.lat === "number" && typeof p.lon === "number");
    const hotels = (opts.hotels || []).filter((h) => coordsOf(h));
    const points = [];
    places.forEach((p) => points.push([p.lat, p.lon]));
    hotels.forEach((h) => { const c = coordsOf(h); points.push([c.lat, c.lon]); });
    if (!points.length) {
      el.innerHTML = `<p class="empty">Нет координат для этой карты — маркеры без источника не ставим.</p>`;
      return null;
    }
    const map = L.map(el, { scrollWheelZoom: false, tap: true }).fitBounds(points, { padding: [28, 28], maxZoom: opts.maxZoom || 13 });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);
    el._leaflet = map;
    setTimeout(() => map.invalidateSize(), 80);

    places.forEach((p) => {
      const color = KIND_COLOR[p.kind] || "#1f4e79";
      const r = p.kind === "airport" ? 10 : (p.kind === "bus_station" ? 8 : 7);
      const lines = [
        p.role ? esc(p.role) : "",
        p.kind === "pier" ? "Пирс / паромный терминал (OSM)" : (p.kind === "airport" ? "Аэропорт (OSM)" : (p.kind === "bus_station" ? "Автовокзал (OSM)" : "")),
        p.osm_name ? "В OSM: " + esc(p.osm_name) : "",
        p.note ? esc(p.note) : "",
        "Источник: " + esc(p.source || "OpenStreetMap Nominatim") + (p.checked_at ? ", проверка " + esc(p.checked_at) : "")
      ].filter(Boolean);
      addCircle(map, p.lat, p.lon, color, r, p.name_ru || p.name, popupHtml(p.name_ru || p.name, lines, p.lat, p.lon));
    });

    hotels.forEach((h) => {
      const c = coordsOf(h);
      const color = DEST_COLOR[h.destination] || "#2c6b3c";
      const near = nearestPier(c.lat, c.lon, opts.allPlaces || places);
      const dist = near
        ? `Ближайший пирс по прямой: ${esc(fmtMeters(near.meters))} до ${esc(near.place.name_ru || near.place.name)} (не маршрут по дороге).`
        : "Ближайший пирс: нет данных.";
      const href = opts.hotelHref ? opts.hotelHref(h.id) : ("/hotels/" + String(h.id).replace(/_/g, "-"));
      const extra = `<p><a href="${esc(href)}">Страница отеля</a></p><p>${esc(dist)}</p>`;
      const lines = [
        esc(DEST_RU[h.destination] || h.destination || "") + (h.area ? " · " + esc(h.area) : ""),
        h.is_tour_hotel ? "Есть в туре BG" : "",
        "Источник координат: " + esc(c.source || "OpenStreetMap Nominatim") + (c.checked_at ? ", проверка " + esc(c.checked_at) : "")
      ].filter(Boolean);
      addCircle(map, c.lat, c.lon, color, 8, h.name, popupHtml(h.name, lines, c.lat, c.lon, extra));
    });

    if (opts.nearby && opts.nearby.length) {
      opts.nearby.forEach((n) => {
        if (typeof n.lat !== "number" || typeof n.lon !== "number") return;
        addCircle(map, n.lat, n.lon, "#888", 5, n.name, popupHtml(n.name, [esc(n.kind || "POI"), "Источник: Overpass, " + esc(n.checked_at || "")], n.lat, n.lon));
      });
    }
    return map;
  }

  global.TravelMap = {
    DEST_COLOR, DEST_RU, KIND_COLOR, haversine, fmtMeters, googleLink, yandexLink,
    mapButtons, coordsOf, nearestPier, init
  };
})(window);
