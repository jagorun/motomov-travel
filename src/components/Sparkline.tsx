import { pointValue, priceDelta } from "../lib/format";

/* Чистый SVG — рендерится на сборке, без JS в браузере. */
export default function Sparkline({ points, valueKey }: { points?: any[]; valueKey?: string }) {
  const pts = (points || [])
    .filter((p) => p.at && pointValue(p, valueKey) != null)
    .map((p) => ({ t: new Date(p.at).getTime(), y: pointValue(p, valueKey) as number }));
  const delta = priceDelta(points || [], valueKey);
  const w = 96, h = 30, pad = 4;
  let svg = null;
  if (pts.length > 1) {
    let tMin = Math.min(...pts.map((p) => p.t)), tMax = Math.max(...pts.map((p) => p.t));
    if (tMin === tMax) { tMin -= 86400000; tMax += 86400000; }
    let yMin = Math.min(...pts.map((p) => p.y)), yMax = Math.max(...pts.map((p) => p.y));
    if (yMin === yMax) { yMin -= 1; yMax += 1; }
    const x = (t: number) => pad + ((t - tMin) / (tMax - tMin)) * (w - pad * 2);
    const y = (v: number) => pad + (1 - (v - yMin) / (yMax - yMin)) * (h - pad * 2);
    const d = pts.map((p, i) => (i ? "L" : "M") + x(p.t).toFixed(1) + " " + y(p.y).toFixed(1)).join(" ");
    svg = (
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="rounded-md bg-leaf-50/90" role="img" aria-label={pts.length === 1 ? "одна точка" : pts.length + " точек"}>
        <path d={d} fill="none" stroke="#2c6b3c" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={x(p.t)} cy={y(p.y)} r={pts.length === 1 ? 3.4 : 1.8} fill="#2c6b3c" />
        ))}
      </svg>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3">
      {svg}
      <span className={`text-xs ${delta.cls}`}>{delta.text}</span>
    </div>
  );
}
