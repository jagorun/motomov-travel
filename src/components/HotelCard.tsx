import Sparkline from "./Sparkline";
import { beachWords, hotelHref, money, nightRub, PLACE_COLOR, placeTitle } from "../lib/format";

export default function HotelCard({ h, series }: { h: any; series?: any }) {
  const price = nightRub(h);
  const beach = beachWords((h.distances || {}).beach);
  const pier = (h.distances || {}).pier;
  const r = h.rating || {};
  const hasScore = r.score != null;
  const color = PLACE_COLOR[h.destination] || "#2c6b3c";
  const priceNote = (h.price && h.price.price_per_night_note) || h.price_note || "";
  return (
    <a
      href={hotelHref(h.id)}
      id={h.id}
      className="card-link group relative flex h-full flex-col gap-2 overflow-hidden"
      style={{ borderTop: `4px solid ${color}` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color }}>
          {placeTitle(h.destination, h.area)}
        </p>
        {h.is_tour_hotel && <span className="chip shrink-0">есть в туре BG</span>}
      </div>
      <h3 className="text-xl font-bold leading-tight group-hover:text-leaf-700">{h.name}</h3>
      <div className="flex flex-wrap items-baseline gap-2">
        {hasScore ? (
          <>
            <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-xl bg-leaf-600 px-2 text-lg font-extrabold text-sand-50 tabular-nums">
              {r.score}
            </span>
            <span className="text-sm text-muted">
              из {r.scale || 10}
              {r.reviews_count != null ? ` · ${r.reviews_count} отзывов` : ""}
              {r.platform ? ` · ${r.platform}` : ""}
            </span>
          </>
        ) : (
          <span className="text-sm text-muted">
            {r.label ? `${r.label}${r.platform ? " · " + r.platform : ""} — общую цифру в этой съёмке не сняли` : "отзывы: нет данных"}
          </span>
        )}
      </div>
      <p className="text-sm">
        🏖 {beach.short}
        {pier && pier.label ? (
          <>
            <br />⛴ {pier.label}
            {pier.method ? ` (${pier.method})` : ""}
          </>
        ) : null}
      </p>
      <div className="mt-auto pt-1">
        <p className="price text-lg">
          {price != null ? `${money(price)} / ночь` : h.is_tour_hotel ? "цена тура за двоих — на странице отеля" : "цена на даты поездки: нет данных"}
        </p>
        {priceNote && <p className="text-xs text-muted">{priceNote}</p>}
        {series && <Sparkline points={series.points} valueKey="price_per_night_rub" />}
      </div>
      <span className="text-sm font-semibold text-leaf-600">Подробнее и туры →</span>
    </a>
  );
}
