import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export interface Slide { kicker: string; title: string; text: string; price: string; href: string; bg: string }

export default function Carousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const go = (n: number) => setI((n + slides.length) % slides.length);
  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [hold, slides.length]);
  const s = slides[i];
  return (
    <section aria-roledescription="carousel" aria-label="Лучшие предложения" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="relative overflow-hidden rounded-[1.6rem]" style={{ minHeight: 290 }}>
        <AnimatePresence initial={false}>
          <motion.a key={i} href={s.href} className="absolute inset-0 flex flex-col justify-end p-6 no-underline sm:p-9" style={{ background: s.bg, color: "#faf7f0" }} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
            <span className="text-xs font-bold uppercase tracking-[0.14em] opacity-85">{s.kicker}</span>
            <span className="mt-2 text-2xl font-bold sm:text-4xl">{s.title}</span>
            <span className="mt-2 max-w-xl text-sm opacity-90 sm:text-base">{s.text}</span>
            <span className="mt-4 text-xl font-bold">{s.price} →</span>
          </motion.a>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2">
        <button type="button" className="btn-ghost" aria-label="Назад" onClick={() => go(i - 1)}>‹</button>
        {slides.map((x, n) => (
          <button key={x.title} type="button" aria-label={x.title} aria-current={n === i} onClick={() => go(n)} style={{ width: n === i ? 26 : 9, height: 9, borderRadius: 9, background: n === i ? "#2c6b3c" : "#d8d0bc", transition: "width .3s" }} />
        ))}
        <button type="button" className="btn-ghost" aria-label="Вперёд" onClick={() => go(i + 1)}>›</button>
      </div>
    </section>
  );
}
