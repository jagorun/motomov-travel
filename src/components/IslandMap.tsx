import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { MapPoint } from "../lib/trip";
import { google, yandex } from "../lib/trip";

const LAYERS = [
  { key: "hotels", label: "Отели", color: "#2c6b3c" },
  { key: "beaches", label: "Пляжи", color: "#b8860b" },
  { key: "food", label: "Деревни и морепродукты", color: "#a8432f" },
  { key: "piers", label: "Пирсы", color: "#3d6b8a" },
] as const;

function Fit({ pts }: { pts: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (pts.length) map.fitBounds(pts.map((p) => [p.lat, p.lon] as [number, number]), { padding: [30, 30], maxZoom: 14 });
  }, [map, pts]);
  return null;
}

export default function IslandMap({ points, island, height = 520, switcher = true }: { points: MapPoint[]; island: string; height?: number; switcher?: boolean }) {
  const [isl, setIsl] = useState(island);
  const [on, setOn] = useState<Record<string, boolean>>({ hotels: true, beaches: true, food: true, piers: true });
  const inIsland = useMemo(() => points.filter((p) => p.island === isl && !(p.id === "pier-thammachat")), [points, isl]);
  const shown = inIsland.filter((p) => on[p.layer]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {switcher && [["ko-chang", "Ко Чанг"], ["ko-kood", "Ко Куд"]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={isl === k} className={isl === k ? "btn" : "btn-ghost"} onClick={() => setIsl(k)}>{l}</button>
        ))}
        {LAYERS.map((l) => (
          <button key={l.key} type="button" aria-pressed={on[l.key]} className="btn-ghost" style={{ opacity: on[l.key] ? 1 : 0.45 }} onClick={() => setOn({ ...on, [l.key]: !on[l.key] })}>
            <span style={{ width: 10, height: 10, borderRadius: 9, background: l.color, display: "inline-block" }} /> {l.label}
          </button>
        ))}
      </div>
      <MapContainer center={[11.97, 102.32]} zoom={12} scrollWheelZoom={false} style={{ height, borderRadius: "1.35rem", zIndex: 0 }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
        <Fit pts={inIsland} />
        {shown.map((p) => (
          <CircleMarker key={p.layer + p.id} center={[p.lat, p.lon]} radius={p.layer === "beaches" ? 11 : 8} pathOptions={{ color: "#fffcf6", weight: 2, fillColor: LAYERS.find((l) => l.key === p.layer)!.color, fillOpacity: 0.95 }}>
            <Tooltip direction="top">{p.name}</Tooltip>
            <Popup>
              <strong>{p.name}</strong>
              <p style={{ margin: "6px 0" }}>{p.text}</p>
              {p.href && <p style={{ margin: "6px 0" }}><a href={p.href}>Страница отеля →</a></p>}
              <a href={google(p.lat, p.lon)} target="_blank" rel="noopener noreferrer">Google Карты</a>{" · "}
              <a href={yandex(p.lat, p.lon)} target="_blank" rel="noopener noreferrer">Яндекс Карты</a>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
