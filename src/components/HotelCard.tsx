import Sparkline from "./Sparkline";
import { beachWords, hotelHref, MEAL_RU, money, nightRub, PLACE_COLOR, placeTitle } from "../lib/format";

export default function HotelCard({ h, series }: { h: any; series?: any }) {
  const price = nightRub(h);
  const offer = h.min_offer;
  const beach = beachWords((h.distances || {}).beach);
  const pier = (h.distances || {}).pier;
  const r = h.rating || {};
  const hasScore = r.score != null;
  const color = PLACE_COLOR[h.destination] || "#2c6b3c";
  const priceNote = (h.price && h.price.price_per_night_note) || h.price_note || "";
  const meals = (h.meals || []).map((m: string) => MEAL_RU[m] || m).join(", ");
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
          {h.stars ? ` · ${h.stars}*` : ""}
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
        ) : null}
      </div>
      {(beach.short || (pier && pier.meters != null) || (pier && pier.label && pier.label !== "нет данных")) ? (
        <p className="text-sm">
          {beach.short ? <>🏖 {beach.short}</> : null}
          {pier && pier.label && pier.label !== "нет данных" ? (
            <>
              {beach.short ? <br /> : null}
              ⛴ {pier.label}
              {pier.method ? ` (${pier.method})` : ""}
            </>
          ) : null}
        </p>
      ) : null}
      {meals && <p className="text-sm text-muted">питание в выдаче: {meals}</p>}
      <div className="mt-auto pt-1">
        {offer && offer.price_for_two_rub != null ? (
          <>
            <p className="price text-lg">{money(offer.price_for_two_rub)} за двоих</p>
            <p className="text-xs text-muted">
              минимум BG, вылет {offer.departure_date}, {offer.nights} ночей
              {offer.room ? ` · ${offer.room}` : ""}
              {offer.quota != null ? ` · квота ${offer.quota}` : ""}
            </p>
          </>
        ) : (
          <>
            {price != null ? (
              <>
                <p className="price text-lg">{money(price)} / ночь</p>
                {priceNote && <p className="text-xs text-muted">{priceNote}</p>}
              </>
            ) : null}
          </>
        )}
        {series && <Sparkline points={series.points} valueKey="price_per_night_rub" />}
      </div>
      <span className="text-sm font-semibold text-leaf-600">Подробнее →</span>
    </a>
  );
}
