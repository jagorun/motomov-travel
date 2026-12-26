import flights from "../../data/thailand/flights.json";
import route from "../../data/thailand/route.json";
import beaches from "../../data/thailand/beaches.json";
import places from "../../data/thailand/places.json";
import hotels from "../../data/thailand/hotels.json";
import transfers from "../../data/thailand/transfers.json";
import practical from "../../data/thailand/practical.json";
import budget from "../../data/thailand/budget.json";

export { flights, route, beaches, places, hotels, transfers, practical, budget };
export type Hotel = (typeof hotels.items)[number];

export const ISLANDS: Record<string, string> = { "ko-chang": "Ко Чанг", "ko-kood": "Ко Куд", bkk: "Аэропорт BKK" };
export const rub = (n: number) => n.toLocaleString("ru-RU") + " ₽";
export const priceText = (h: { price_from: number | null; currency: string | null }) =>
  h.price_from == null ? "цена не проверена" : "от " + h.currency + h.price_from;
export const priceRub = (h: { price_from: number | null; currency: string | null }) =>
  h.currency === "$" && h.price_from != null ? "≈ " + rub(Math.round((h.price_from * budget.rates.usd) / 10) * 10) : "";
export const google = (lat: number, lon: number) => "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lon;
export const yandex = (lat: number, lon: number) => "https://yandex.ru/maps/?pt=" + lon + "," + lat + "&z=16&l=map";
export const googleSearch = (name: string) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name + " Thailand");
export const yandexSearch = (name: string) => "https://yandex.ru/maps/?text=" + encodeURIComponent(name + " Thailand");

export function mapPoints() {
  const pts: MapPoint[] = [];
  hotels.items.forEach((h) => {
    if (h.lat != null && h.lon != null && h.island !== "bkk")
      pts.push({ id: h.slug, island: h.island, layer: "hotels", name: h.name, lat: h.lat, lon: h.lon, text: "Рейтинг " + h.rating + " (" + h.reviews + " отз.), " + priceText(h) + " за ночь", href: "/hotels/" + h.slug });
  });
  beaches.items.forEach((b) => pts.push({ id: b.id, island: b.island, layer: "beaches", name: b.name, lat: b.lat, lon: b.lon, text: b.text }));
  places.items.forEach((p) => pts.push({ id: p.id, island: p.island, layer: p.type === "pier" ? "piers" : "food", name: p.name, lat: p.lat, lon: p.lon, text: p.text }));
  return pts;
}
export interface MapPoint { id: string; island: string; layer: "hotels" | "beaches" | "food" | "piers"; name: string; lat: number; lon: number; text: string; href?: string }
