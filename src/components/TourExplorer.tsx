import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import TourCard from "./TourCard";
import type { TourView } from "../lib/tours";

const KINDS: [string, string][] = [
  ["", "Все маршруты"],
  ["pattaya", "Паттайя"],
  ["bkk_pattaya", "Бангкок и Паттайя"],
  ["samet", "С Ко Саметом"],
  ["chang", "С Ко Чангом"],
];

const SORTS: [string, string][] = [
  ["price", "по цене"],
  ["date", "по дате вылета"],
  ["nights", "по числу ночей"],
];

export default function TourExplorer({ tours }: { tours: TourView[] }) {
  const [kind, setKind] = useState("");
  const [windowOnly, setWindowOnly] = useState(true);
  const [sort, setSort] = useState("price");

  const list = useMemo(() => {
    let l = tours.slice();
    if (windowOnly) l = l.filter((t) => t.in_window);
    if (kind) l = l.filter((t) => t.kind === kind);
    l.sort((a, b) => {
      if (sort === "date") {
        const d = a.departure_date.localeCompare(b.departure_date);
        return d !== 0 ? d : a.nights - b.nights || a.price_for_two_rub - b.price_for_two_rub;
      }
      if (sort === "nights") {
        const n = b.nights - a.nights;
        return n !== 0 ? n : a.price_for_two_rub - b.price_for_two_rub;
      }
      return a.price_for_two_rub - b.price_for_two_rub;
    });
    return l;
  }, [tours, kind, windowOnly, sort]);

  return (
    <div>
      <div className="glass sticky top-[4.5rem] z-20 mb-5 flex flex-wrap items-center gap-2 p-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Маршрут">
          {KINDS.map(([v, l]) => (
            <button
              key={v || "all"}
              type="button"
              aria-pressed={kind === v}
              onClick={() => setKind(v)}
              className={
                "rounded-full px-3 py-1.5 text-sm font-medium transition " +
                (kind === v ? "bg-leaf-600 text-sand-50 shadow" : "bg-white/80 text-ink-soft ring-1 ring-leaf-600/20 hover:bg-leaf-50")
              }
            >
              {l}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={windowOnly} onChange={(e) => setWindowOnly(e.target.checked)} />
          только обратно 21 или 22 февраля
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-muted">
          Сортировка
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-leaf-600/25 bg-white/90 px-2 py-1.5 text-sm text-ink"
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted mb-3 text-sm">Показано: {list.length}</p>
      {list.length === 0 ? (
        <p className="card text-sm text-muted">Нет туров с такими фильтрами. Снимите ограничение по датам или выберите другой маршрут.</p>
      ) : (
        <motion.div layout className="grid gap-4 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {list.map((t) => (
              <motion.div
                key={t.key}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
              >
                <TourCard tour={t} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
