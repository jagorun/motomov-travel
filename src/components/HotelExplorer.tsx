import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import HotelCard from "./HotelCard";
import { findHotelSeries, PLACE_RU, sortHotels } from "../lib/format";

const DESTS: [string, string][] = [
  ["", "Все места"],
  ["pattaya", "Паттайя"],
  ["ko_larn", "Ко Лан"],
  ["ko_samet", "Ко Самет"],
  ["ko_chang", "Ко Чанг"],
  ["bangkok", "Бангкок"],
];
const SORTS: [string, string][] = [
  ["rating", "по оценке гостей"],
  ["location", "по расположению"],
  ["price", "по цене за ночь"],
];

export default function HotelExplorer({ hotels, hist }: { hotels: any[]; hist: any }) {
  const [dest, setDest] = useState("");
  const [sort, setSort] = useState("rating");
  const [tour, setTour] = useState(false);
  const [rated, setRated] = useState(false);
  const list = useMemo(() => {
    let l = hotels.slice();
    if (dest) l = l.filter((h) => h.destination === dest);
    if (tour) l = l.filter((h) => h.is_tour_hotel);
    if (rated) l = l.filter((h) => h.rating && h.rating.score != null);
    return sortHotels(l, sort);
  }, [hotels, dest, sort, tour, rated]);

  return (
    <div>
      <div className="glass sticky top-[4.5rem] z-20 mb-5 flex flex-wrap items-center gap-2 p-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Место">
          {DESTS.map(([v, l]) => (
            <button
              key={v || "all"}
              type="button"
              aria-pressed={dest === v}
              onClick={() => setDest(v)}
              className={
                "rounded-full px-3 py-1.5 text-sm font-medium transition " +
                (dest === v ? "bg-leaf-600 text-sand-50 shadow" : "bg-white/80 text-ink-soft ring-1 ring-leaf-600/20 hover:bg-leaf-50")
              }
            >
              {l}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-2 text-sm text-muted">
          Сортировка
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-leaf-600/25 bg-white/90 px-2 py-1.5 text-sm text-ink"
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="inline-flex items-center gap-1.5 text-sm text-muted">
          <input type="checkbox" checked={tour} onChange={(e) => setTour(e.target.checked)} /> только отели туров BG
        </label>
        <label className="inline-flex items-center gap-1.5 text-sm text-muted">
          <input type="checkbox" checked={rated} onChange={(e) => setRated(e.target.checked)} /> только с оценкой
        </label>
      </div>
      <p className="muted mb-3 text-sm">
        Показано: {list.length} {dest ? `· ${PLACE_RU[dest]}` : ""}
      </p>
      <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((h) => (
            <motion.div
              key={h.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
            >
              <HotelCard h={h} series={findHotelSeries(hist, h.id)} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {!list.length && <p className="muted mt-4">Нет отелей по фильтру.</p>}
    </div>
  );
}
