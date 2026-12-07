import { Plane, Building2, Bus, Shield, UtensilsCrossed, Check, Minus, Star, ArrowRight } from "lucide-react";
import Sparkline from "./Sparkline";
import { money } from "../lib/format";
import { nightsWord, type IncludeItem, type TourView } from "../lib/tours";

const ICONS: Record<string, typeof Plane> = {
  flight: Plane,
  hotel: Building2,
  transfer: Bus,
  insurance: Shield,
  meals: UtensilsCrossed,
};

const TONE: Record<string, string> = {
  gold: "chip-gold",
  leaf: "chip",
  sea: "chip-sea",
  warn: "chip-warn",
  neutral: "chip",
};

export default function TourCard({
  tour,
  compact = false,
  highlight = false,
}: {
  tour: TourView;
  compact?: boolean;
  highlight?: boolean;
}) {
  const ring = highlight || tour.recommended || tour.official_samet || tour.cheapest_in_window;
  return (
    <article
      className={
        "card flex h-full flex-col " +
        (tour.recommended ? "ring-2 ring-gold-500/70 " : ring ? "ring-2 ring-leaf-500/50 " : "")
      }
    >
      <div className="flex flex-wrap gap-1.5">
        {tour.badges.map((b) => (
          <span key={b.text} className={"chip " + (TONE[b.tone] || "")}>
            {b.text}
          </span>
        ))}
      </div>
      <h2 className="mt-2 text-lg font-bold leading-snug sm:text-xl">{tour.title}</h2>
      <p className="kicker mt-3">за двоих</p>
      <p className="price mt-0.5 text-3xl text-leaf-700 sm:text-4xl">{money(tour.price_for_two_rub)}</p>

      <p className="mt-3 flex flex-wrap gap-x-2 gap-y-0.5 text-sm">
        <span className="whitespace-nowrap">Туда <b>{tour.departure_label}</b></span>
        <span className="whitespace-nowrap">обратно <b>{tour.back_label}</b></span>
        <span className="whitespace-nowrap">{tour.nights} {nightsWord(tour.nights)}</span>
      </p>

      {tour.steps.length > 0 && (
        <div className="mt-4">
          <p className="kicker mb-2">Маршрут</p>
          <ol className="tour-steps">
            {tour.steps.map((s, i) => (
              <li key={i} className="tour-step">
                {i > 0 && (
                  <ArrowRight size={14} className="tour-step-arrow text-leaf-600" aria-hidden="true" />
                )}
                <div>
                  <p className="font-semibold leading-tight">{s.place}</p>
                  {s.nights != null && <p className="text-xs text-muted">{s.nights} {nightsWord(s.nights)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {!compact && tour.steps.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {tour.steps.map((s, i) => (
            <li key={i} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              {s.href ? (
                <a href={s.href} className="font-semibold">
                  {s.hotelName}
                </a>
              ) : (
                <span className="font-semibold">{s.hotelName}</span>
              )}
              {s.nights != null && <span className="text-muted">{s.nights} {nightsWord(s.nights)}</span>}
              <HotelRating rating={s.rating} />
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-4 flex flex-wrap gap-1.5">
        {tour.included.map((inc) => (
          <IncludeRow key={inc.key} inc={inc} />
        ))}
      </ul>

      {tour.seats_label && <p className="mt-3 text-sm text-muted">{tour.seats_label}</p>}

      {!compact && (tour.pros.length > 0 || tour.cons.length > 0) && (
        <ul className="mt-3 space-y-1 text-sm">
          {tour.pros.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-0.5 font-bold text-leaf-600" aria-hidden="true">
                +
              </span>
              <span>{t}</span>
            </li>
          ))}
          {tour.cons.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-0.5 font-bold text-warn" aria-hidden="true">
                −
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      )}

      {tour.series && tour.series.points && tour.series.points.length > 1 && (
        <Sparkline points={tour.series.points} valueKey="price_for_two_rub" />
      )}

      <p className="source mt-auto pt-3">
        Источник цены:{" "}
        {tour.source ? (
          <a href={tour.source} target="_blank" rel="noopener noreferrer">
            {tour.source_label}
          </a>
        ) : (
          tour.source_label
        )}
        {tour.checked_label ? " · проверка " + tour.checked_label : ""}
      </p>
    </article>
  );
}

function HotelRating({ rating }: { rating: TourView["steps"][number]["rating"] }) {
  if (!rating || rating.score == null) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted">
      <Star size={12} className="text-gold-500" fill="currentColor" aria-hidden="true" />
      <span className="tabular-nums font-semibold text-ink">
        {Number(rating.score).toLocaleString("ru-RU", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
      </span>
      <span>
        из {rating.scale}
        {rating.reviews != null ? " · " + rating.reviews : ""}
        {rating.platform ? " · " + rating.platform : ""}
      </span>
    </span>
  );
}

function IncludeRow({ inc }: { inc: IncludeItem }) {
  const Icon = ICONS[inc.key] || Check;
  return (
    <li
      className={
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap " +
        (inc.ok ? "bg-leaf-50 text-leaf-700" : "bg-sand-200 text-muted")
      }
    >
      {inc.ok ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : <Minus size={12} strokeWidth={3} aria-hidden="true" />}
      <Icon size={12} aria-hidden="true" />
      <span>
        {inc.label}
        {inc.note ? ": " + inc.note : ""}
      </span>
    </li>
  );
}
