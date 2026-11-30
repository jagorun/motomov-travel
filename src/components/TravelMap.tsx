import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import {
  fmtMeters,
  googleLink,
  hotelHref,
  KIND_COLOR,
  nearestPier,
  PLACE_COLOR,
  PLACE_RU,
  yandexLink,
} from "../lib/format";

type Place = any;
type Hotel = any;

const GROUP_TO_DEST: Record<string, string> = {
  pattaya: "pattaya",
  ko_larn: "ko_larn",
  ban_phe: "ko_samet",
  ko_samet: "ko_samet",
  trat: "ko_chang",
  ko_chang: "ko_chang",
  bangkok: "bangkok",
};

const FILTERS: [string, string][] = [
  ["all", "Все"],
  ["pattaya", "Паттайя"],
  ["ko_larn", "Ко Лан"],
  ["ko_samet", "Ко Самет"],
  ["ko_chang", "Ко Чанг"],
  ["bangkok", "Бангкок"],
];

function MapButtons({ lat, lon }: { lat: number; lon: number }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
      <a className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }} href={googleLink(lat, lon)} target="_blank" rel="noopener noreferrer">
        Открыть в Google Maps
      </a>
      <a className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }} href={yandexLink(lat, lon)} target="_blank" rel="noopener noreferrer">
        Открыть в Яндекс Картах
      </a>
    </div>
  );
}

function kindLabel(k: string) {
  if (k === "pier") return "Пирс / паромный терминал (OSM)";
  if (k === "airport") return "Аэропорт (OSM)";
  if (k === "bus_station") return "Автовокзал (OSM)";
  if (k === "beach") return "Пляж (OSM)";
  if (k === "convenience") return "Магазин (OSM)";
  return "";
}

function isTransport(p: Place) {
  return p.kind === "pier" || p.kind === "airport" || p.kind === "bus_station";
}
function isNearby(p: Place) {
  return p.kind === "beach" || p.kind === "convenience";
}

const SVG: Record<string, string> = {
  sight: '<path d="M12 2l2.9 6.9L22 9.3l-5.5 4.8L18.2 21 12 17.3 5.8 21l1.7-6.9L2 9.3l7.1-.4z"/>',
  beach: '<path d="M2 20c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/><path d="M12 4v12"/><path d="M4 10a8 8 0 0 1 16 0z"/>',
  hotel: '<path d="M3 21V7l9-4 9 4v14"/><path d="M9 21v-6h6v6"/>',
};
const SIGHT_COLOR: Record<string, string> = { sight: "#b5452f", beach: "#d49a1f", hotel: "#2c6b3c" };
function pinIcon(kind: string, label?: string) {
  const c = SIGHT_COLOR[kind] || "#2c6b3c";
  const svg = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${SVG[kind] || ""}</svg>`;
  const lab = label ? `<b class="pin-label">${label}</b>` : "";
  return L.divIcon({
    html: `<span class="pin" style="background:${c}">${svg}</span>${lab}`,
    className: "pin-wrap",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}
function Stars({ r, n, src }: { r?: number; n?: number; src?: string }) {
  if (r == null) return <p style={{ margin: "4px 0", fontSize: 12 }}>Рейтинг: нет данных</p>;
  return (
    <p style={{ margin: "4px 0" }}>
      <b style={{ background: "#1f6b3c", color: "#fff", borderRadius: 6, padding: "1px 6px" }}>★ {r.toFixed(1)}</b>{" "}
      <span style={{ fontSize: 12 }}>{n?.toLocaleString("ru-RU")} отзывов · {src || "Google Maps"}</span>
    </p>
  );
}

const clusterIcon = (cluster: any) =>
  L.divIcon({
    html: `<div><span>${cluster.getChildCount()}</span></div>`,
    className: "marker-cluster marker-cluster-small",
    iconSize: L.point(40, 40, true),
  });

export default function TravelMap({
  places,
  allPlaces,
  hotels,
  height = 560,
  showFilters = true,
  cluster = true,
  initialFilter = "all",
  sights = [],
  bgHotels = [],
}: {
  sights?: any[];
  bgHotels?: any[];
  places: Place[];
  allPlaces?: Place[];
  hotels: Hotel[];
  height?: number;
  showFilters?: boolean;
  cluster?: boolean;
  initialFilter?: string;
}) {
  const [filter, setFilter] = useState(initialFilter);
  const [showPiers, setShowPiers] = useState(true);
  const [showHotels, setShowHotels] = useState(true);
  const [showNearby, setShowNearby] = useState(true);
  const [showSights, setShowSights] = useState(true);
  const [showBeaches, setShowBeaches] = useState(true);
  const pool = allPlaces || places;
  const inF = (g: string) => filter === "all" || GROUP_TO_DEST[g] === filter || g === filter;
  const visSights = useMemo(() => (sights || []).filter((p) => typeof p.lat === "number" && inF(p.group)), [sights, filter]);
  const curatedIds = useMemo(() => new Set((hotels || []).map((h) => h.id)), [hotels]);
  const visBg = useMemo(
    () =>
      (bgHotels || []).filter(
        (h) => typeof h.lat === "number" && !curatedIds.has(h.id) && inF(h.district === "samet" ? "ko_samet" : "pattaya"),
      ),
    [bgHotels, filter, curatedIds],
  );

  const visPlaces = useMemo(
    () =>
      (places || []).filter(
        (p) =>
          typeof p.lat === "number" &&
          isTransport(p) &&
          (filter === "all" || GROUP_TO_DEST[p.group] === filter || p.group === filter),
      ),
    [places, filter],
  );
  const visNearby = useMemo(
    () =>
      (places || []).filter(
        (p) =>
          typeof p.lat === "number" &&
          isNearby(p) &&
          !(sights || []).some((x) => x.id === p.id) &&
          (filter === "all" || GROUP_TO_DEST[p.group] === filter || p.group === filter),
      ),
    [places, filter],
  );
  const visHotels = useMemo(
    () =>
      (hotels || []).filter(
        (h) => h.coordinates && typeof h.coordinates.lat === "number" && (filter === "all" || h.destination === filter),
      ),
    [hotels, filter],
  );

  const bounds = useMemo(() => {
    const pts: [number, number][] = [];
    visPlaces.forEach((p) => pts.push([p.lat, p.lon]));
    if (showNearby) visNearby.forEach((p) => pts.push([p.lat, p.lon]));
    visSights.forEach((p) => pts.push([p.lat, p.lon]));
    visHotels.forEach((h) => pts.push([h.coordinates.lat, h.coordinates.lon]));
    if (showHotels) visBg.forEach((h) => pts.push([h.lat, h.lon]));
    if (!pts.length) return null;
    return L.latLngBounds(pts).pad(0.15);
  }, [visPlaces, visNearby, visHotels, showNearby, visSights, visBg, showHotels]);

  const bgMarkers = showHotels
    ? visBg.map((h) => (
        <Marker key={"bg-" + h.id} position={[h.lat, h.lon]} icon={pinIcon("hotel", h.rating ? "★" + h.rating.toFixed(1) : undefined)}>
          <Tooltip direction="top" offset={[0, -14]}>{h.name}</Tooltip>
          <Popup maxWidth={290}>
            <strong style={{ fontSize: 15 }}>{h.name} {h.stars ? h.stars + "★" : ""}</strong>
            <p style={{ margin: "4px 0" }}>Отель из тура BG{h.rank ? ` · №${h.rank} в рейтинге района` : ""}</p>
            <Stars r={h.rating} n={h.reviews} src={h.rating_source} />
            <p style={{ margin: "4px 0" }}>
              Тур BG за двоих: <b>{h.price_for_two_rub.toLocaleString("ru-RU")} ₽</b> ({h.departure}, {h.nights} н.)
            </p>
            <p style={{ margin: "4px 0" }}><a href="/rating">Весь рейтинг →</a></p>
            <p style={{ margin: "4px 0", fontSize: 11, color: "#5c645c" }}>Координаты: {h.coord_source}, проверка 2026-11-30</p>
            <MapButtons lat={h.lat} lon={h.lon} />
          </Popup>
        </Marker>
      ))
    : [];

  const hotelMarkers = showHotels
    ? visHotels.map((h) => {
        const c = h.coordinates;
        const near = nearestPier(c.lat, c.lon, pool);
        return (
          <CircleMarker
            key={"h-" + h.id}
            center={[c.lat, c.lon]}
            radius={9}
            pathOptions={{ color: "#fffcf6", weight: 2, fillColor: PLACE_COLOR[h.destination] || "#2c6b3c", fillOpacity: 0.95 }}
          >
            <Tooltip direction="top" offset={[0, -8]}>{h.name}</Tooltip>
            <Popup maxWidth={290}>
              <strong style={{ fontSize: 15 }}>{h.name}</strong>
              <p style={{ margin: "4px 0" }}>
                {PLACE_RU[h.destination] || h.destination}
                {h.area ? " · " + h.area : ""}
                {h.is_tour_hotel ? " · есть в туре BG" : ""}
              </p>
              <p style={{ margin: "4px 0" }}>
                {near
                  ? `Ближайший пирс по прямой: ${fmtMeters(near.meters)} до ${near.place.name_ru || near.place.name} (не маршрут по дороге).`
                  : "Ближайший пирс: нет данных."}
              </p>
              <p style={{ margin: "4px 0" }}>
                <a href={hotelHref(h.id)}>Страница отеля →</a>
              </p>
              <p style={{ margin: "4px 0", fontSize: 11, color: "#5c645c" }}>
                Координаты: {c.source || "OpenStreetMap Nominatim"}, проверка {c.checked_at || "2026-11-30"} · {c.lat.toFixed(6)}, {c.lon.toFixed(6)}
              </p>
              <MapButtons lat={c.lat} lon={c.lon} />
            </Popup>
          </CircleMarker>
        );
      })
    : [];

  return (
    <div>
      {showFilters && (
        <div className="mb-3 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Фильтр карты">
          {FILTERS.map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setFilter(v)}
              aria-pressed={filter === v}
              className={
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition " +
                (filter === v ? "bg-leaf-600 text-sand-50 shadow" : "bg-white/80 text-ink-soft ring-1 ring-leaf-600/20 hover:bg-leaf-50")
              }
            >
              {v !== "all" && (
                <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: PLACE_COLOR[v] }} />
              )}
              {l}
            </button>
          ))}
          <span className="ml-1 flex flex-wrap gap-1.5" aria-label="Слои">
            {([
              ["Отели", showHotels, setShowHotels, "#2c6b3c"],
              ["Пляжи", showBeaches, setShowBeaches, "#d49a1f"],
              ["Места", showSights, setShowSights, "#b5452f"],
              ["Пирсы и транспорт", showPiers, setShowPiers, "#1f4e79"],
            ] as [string, boolean, (v: boolean) => void, string][]).map(([l, v, set, c]) => (
              <button key={l} type="button" aria-pressed={v} onClick={() => set(!v)} className={"layer-chip" + (v ? " on" : "")}>
                <i style={{ background: c }} />
                {l}
              </button>
            ))}
          </span>
          {visNearby.length > 0 && (
            <button type="button" aria-pressed={showNearby} onClick={() => setShowNearby(!showNearby)} className={"layer-chip" + (showNearby ? " on" : "")}>
              <i style={{ background: "#2f6f6f" }} />
              7-Eleven
            </button>
          )}
        </div>
      )}
      <div className="overflow-hidden rounded-2xl ring-1 ring-leaf-600/20 shadow-lg" style={{ height }}>
        {bounds ? (
          <MapContainer
            key={filter}
            bounds={bounds}
            scrollWheelZoom={false}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />
            {showPiers &&
              visPlaces.map((p) => (
                <CircleMarker
                  key={"p-" + p.id}
                  center={[p.lat, p.lon]}
                  radius={p.kind === "airport" ? 11 : 8}
                  pathOptions={{ color: "#fffcf6", weight: 2, fillColor: KIND_COLOR[p.kind] || "#1f4e79", fillOpacity: 0.95 }}
                >
                  <Tooltip direction="top" offset={[0, -8]}>{p.name_ru || p.name}</Tooltip>
                  <Popup maxWidth={290}>
                    <strong style={{ fontSize: 15 }}>{p.name_ru || p.name}</strong>
                    {p.role && <p style={{ margin: "4px 0" }}>{p.role}</p>}
                    <p style={{ margin: "4px 0", fontSize: 12 }}>{kindLabel(p.kind)}{p.osm_name ? " · в OSM: " + p.osm_name : ""}</p>
                    {p.note && <p style={{ margin: "4px 0", fontSize: 12 }}>{p.note}</p>}
                    <p style={{ margin: "4px 0", fontSize: 11, color: "#5c645c" }}>
                      Источник: {p.source || "OpenStreetMap Nominatim"}, проверка {p.checked_at} · {p.lat.toFixed(6)}, {p.lon.toFixed(6)}
                    </p>
                    <MapButtons lat={p.lat} lon={p.lon} />
                  </Popup>
                </CircleMarker>
              ))}
            {showNearby &&
              visNearby.map((p) => (
                <CircleMarker
                  key={"n-" + p.id}
                  center={[p.lat, p.lon]}
                  radius={7}
                  pathOptions={{ color: "#fffcf6", weight: 2, fillColor: KIND_COLOR[p.kind] || "#c4a35a", fillOpacity: 0.95 }}
                >
                  <Tooltip direction="top" offset={[0, -8]}>{p.name_ru || p.name}</Tooltip>
                  <Popup maxWidth={290}>
                    <strong style={{ fontSize: 15 }}>{p.name_ru || p.name}</strong>
                    {p.role && <p style={{ margin: "4px 0" }}>{p.role}</p>}
                    <p style={{ margin: "4px 0", fontSize: 12 }}>{kindLabel(p.kind)}{p.osm_name ? " · в OSM: " + p.osm_name : ""}</p>
                    <p style={{ margin: "4px 0", fontSize: 11, color: "#5c645c" }}>
                      Источник: {p.source || "OpenStreetMap Nominatim"}, проверка {p.checked_at} · {p.lat.toFixed(6)}, {p.lon.toFixed(6)}
                    </p>
                    <MapButtons lat={p.lat} lon={p.lon} />
                  </Popup>
                </CircleMarker>
              ))}
            {visSights
              .filter((p) => (p.kind === "beach" ? showBeaches : showSights))
              .map((p) => (
                <Marker key={"s-" + p.id} position={[p.lat, p.lon]} icon={pinIcon(p.kind, p.rating ? "★" + p.rating.toFixed(1) : undefined)}>
                  <Tooltip direction="top" offset={[0, -14]}>{p.name_ru}</Tooltip>
                  <Popup maxWidth={290}>
                    <strong style={{ fontSize: 15 }}>{p.name_ru}</strong>
                    <p style={{ margin: "4px 0", fontSize: 12 }}>{p.kind === "beach" ? "Пляж" : "Место, которое советуют"}</p>
                    <Stars r={p.rating} n={p.reviews} />
                    <p style={{ margin: "4px 0" }}>
                      Почему советуют: {p.why}{" "}
                      <a href={p.why_source} target="_blank" rel="noopener noreferrer">источник</a>
                    </p>
                    <p style={{ margin: "4px 0", fontSize: 11, color: "#5c645c" }}>
                      Координаты: {p.coord_source}, проверка {p.checked_at}
                    </p>
                    <MapButtons lat={p.lat} lon={p.lon} />
                  </Popup>
                </Marker>
              ))}
            {cluster ? (
              <MarkerClusterGroup chunkedLoading iconCreateFunction={clusterIcon} showCoverageOnHover={false} maxClusterRadius={36}>
                {hotelMarkers}
                {bgMarkers}
              </MarkerClusterGroup>
            ) : (
              [...hotelMarkers, ...bgMarkers]
            )}
          </MapContainer>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-muted">
            Нет координат для этого фильтра — маркеры без источника не ставим.
          </div>
        )}
      </div>
    </div>
  );
}
