import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Hotel } from "../lib/trip";
import { ISLANDS, priceRub, priceText } from "../lib/trip";

export default function HotelList({ items, islandFilter = true }: { items: Hotel[]; islandFilter?: boolean }) {
  const [isl, setIsl] = useState("all");
  const [sort, setSort] = useState("pick");
  const [cheap, setCheap] = useState(false);
  const list = items
    .filter((h) => (isl === "all" || h.island === isl) && (!cheap || (h.price_from != null && h.price_from <= 50)))
    .sort((a, b) =>
      sort === "price" ? (a.price_from ?? 1e9) - (b.price_from ?? 1e9)
      : sort === "rating" ? b.rating - a.rating
      : Number(b.pick) - Number(a.pick));
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {islandFilter && [["all", "Все"], ["ko-chang", "Ко Чанг"], ["ko-kood", "Ко Куд"], ["bkk", "У аэропорта"]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={isl === k} className={isl === k ? "btn" : "btn-ghost"} onClick={() => setIsl(k)}>{l}</button>
        ))}
        <button type="button" aria-pressed={cheap} className={cheap ? "btn" : "btn-ghost"} onClick={() => setCheap(!cheap)}>До 50 за ночь</button>
        <label className="text-sm">
          <span className="sr-only">Сортировка</span>
          <select className="btn-ghost" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="pick">Сначала советую</option>
            <option value="price">Сначала дешевле</option>
            <option value="rating">По рейтингу</option>
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((h) => (
            <motion.a layout key={h.slug} href={"/hotels/" + h.slug} className="card-link" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="chip chip-sea">{ISLANDS[h.island]}</span>
                {h.pick && <span className="chip chip-gold">советую</span>}
                <span className="chip">★ {h.rating} · {h.reviews.toLocaleString("ru-RU")} отз.</span>
              </div>
              <h3 className="mt-2 text-lg font-bold">{h.name}</h3>
              <p className="muted text-sm">{h.area}{h.walk ? " · " + h.walk : ""}</p>
              <p className="mt-2 text-sm">{h.text}</p>
              {h.con && <p className="mt-1 text-sm" style={{ color: "var(--color-warn)" }}>Минус: {h.con}</p>}
              <p className="price mt-3 text-xl">{priceText(h)} <span className="muted text-sm font-normal">за ночь {priceRub(h)}</span></p>
            </motion.a>
          ))}
        </AnimatePresence>
      </div>
      {!list.length && <p className="muted">По этому фильтру отелей нет.</p>}
      <p className="source">Цены «от» на Kayak или Agoda, проверено 26.12.2026. Это не цена на даты 7–21.02.2027.</p>
    </div>
  );
}
