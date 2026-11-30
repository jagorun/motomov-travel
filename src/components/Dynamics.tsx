import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatAt, formatDate, HISTORY_NOTE, money, pointValue } from "../lib/format";

const COLORS = ["#2c6b3c", "#b8860b", "#3d6b8a", "#8a3d5c", "#5c645c", "#4a8a3d", "#8a5a2b", "#2f5d8a", "#6b3c8a", "#2c6b6b"];

export type DynSeries = {
  id?: string;
  label: string;
  points: any[];
  last_checked_at?: string;
  in_window?: boolean;
};

function shortName(s: { label: string; departure_date?: string; nights?: number }) {
  let base = s.label || "";
  base = base.replace("Комбинированный тур: ", "").replace("Тур в ", "");
  base = base.split(",")[0].trim();
  base = base.replace("Бангкок - Паттайя", "Бангкок–Паттайя")
    .replace("Паттайя - Ко Чанг - Бангкок", "Чанг")
    .replace("Бангкок - Самет - Паттайя", "Самет");
  const dep = (s.departure_date || "").replace(".2027", "");
  const n = s.nights != null ? String(s.nights) + "н" : "";
  return [base, dep, n].filter(Boolean).join(" · ");
}

function Spark({ values, color }: { values: (number | null)[]; color: string }) {
  const vals = values.filter((v): v is number => v != null);
  if (vals.length < 2) {
    return (
      <svg className="spark" viewBox="0 0 64 24" aria-hidden="true" width="64" height="24">
        <circle cx="56" cy="12" r="3" fill={color} />
      </svg>
    );
  }
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const w = 64, h = 24, pad = 2;
  const pts = values
    .map((v, i) => {
      if (v == null) return null;
      const x = pad + (i * (w - pad * 2)) / Math.max(1, values.length - 1);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    })
    .filter(Boolean)
    .join(" ");
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" width="64" height="24">
      <polyline fill="none" stroke={color} strokeWidth="2" points={pts} />
    </svg>
  );
}

export default function Dynamics({
  series,
  valueKey,
  caption,
  unit = "за двоих",
}: {
  series: DynSeries[];
  valueKey: string;
  caption?: string;
  unit?: string;
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const rows = useMemo(() => {
    return (series || [])
      .map((s, i) => {
        const pts = (s.points || []).filter((p) => p.at && pointValue(p, valueKey) != null);
        const cur = pts.length ? pointValue(pts[pts.length - 1], valueKey) : null;
        const prev = pts.length > 1 ? pointValue(pts[pts.length - 2], valueKey) : null;
        const delta = cur != null && prev != null ? cur - prev : null;
        const prevAt = pts.length > 1 ? pts[pts.length - 2].at : null;
        return {
          key: s.id || s.label,
          label: s.label,
          short: shortName(s),
          color: COLORS[i % COLORS.length],
          pts,
          cur,
          prev,
          delta,
          prevAt,
          lastAt: s.last_checked_at || (pts.length ? pts[pts.length - 1].at : null),
          series: pts.map((p) => pointValue(p, valueKey)),
          in_window: s.in_window,
        };
      })
      .filter((r) => r.cur != null)
      .sort((a, b) => (a.cur as number) - (b.cur as number));
  }, [series, valueKey]);

  const barData = rows.map((r) => ({
    name: r.short,
    "Сейчас": r.cur,
    "Прошлая точка": r.prev,
  }));
  const hasPrev = rows.some((r) => r.prev != null);

  const lineRows = useMemo(() => {
    const map = new Map<number, any>();
    rows.forEach((r, i) => {
      r.pts.forEach((p) => {
        const t = new Date(p.at).getTime();
        const row = map.get(t) || { t, label: formatDate(p.at) };
        row["s" + i] = pointValue(p, valueKey);
        map.set(t, row);
      });
    });
    return Array.from(map.values()).sort((a, b) => a.t - b.t);
  }, [rows, valueKey]);

  const focused = focus ? rows.find((r) => r.key === focus) : null;
  const onePoint = rows.every((r) => r.pts.length <= 1);

  if (!rows.length) return <p className="muted text-sm">Пока нет цен для сравнения.</p>;

  return (
    <div>
      {caption && <p className="chart-caption mt-1 text-sm text-muted">{caption}</p>}
      <p className="mt-1 text-xs text-muted">Нажмите карточку — откроется график этой серии. Подсказка как в старой «Динамике»: сравнение с предыдущей точкой съёмки, а не «со вчера», если проверок меньше двух.</p>

      <div className="delta-grid mt-4">
        {rows.map((r) => (
          <button
            key={r.key}
            type="button"
            className={"delta-card" + (focus === r.key ? " is-on" : "")}
            onClick={() => setFocus(focus === r.key ? null : r.key)}
            aria-pressed={focus === r.key}
          >
            <div className="delta-top">
              <h3>{r.short}</h3>
              <Spark values={r.series} color={r.color} />
            </div>
            <div className="delta-price">{money(r.cur)}</div>
            <div className="delta-lines">
              {r.delta == null ? (
                <span className="delta-none">первая точка</span>
              ) : r.delta === 0 ? (
                <span className="delta-none">без изменений</span>
              ) : (
                <span className={r.delta > 0 ? "delta-up" : "delta-down"}>
                  {r.delta > 0 ? "+" : "−"}
                  {money(Math.abs(r.delta))}
                  {r.prevAt ? ` · было ${formatDate(r.prevAt)}` : ""}
                </span>
              )}
              {r.in_window === false && <span className="chip chip-warn ml-0 mt-1">вне окна 21/22</span>}
            </div>
          </button>
        ))}
      </div>

      <h3 className="mt-6 text-base font-bold">Сейчас и прошлая проверка</h3>
      <p className="text-xs text-muted">
        {hasPrev
          ? "Сравнение с предыдущей точкой, где цена изменилась (съёмка примерно раз в два дня)."
          : "Пока у каждой серии одна точка — столбцы «прошлая точка» появятся после первого изменения цены."}
      </p>
      <div className="mt-2 w-full" style={{ height: 280 }} role="img" aria-label="Столбцы текущей и прошлой цены">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={barData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
            <CartesianGrid stroke="rgba(44,107,60,.15)" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#5c645c" }} interval={0} angle={-25} textAnchor="end" height={70} />
            <YAxis tick={{ fontSize: 11, fill: "#5c645c" }} tickFormatter={(v) => Number(v).toLocaleString("ru-RU")} width={64} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: "#243028", border: 0, borderRadius: 12, color: "#f7f4ea", fontSize: 13 }} formatter={(value: any, name: any) => [money(value), name]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Сейчас" fill="rgba(44,107,60,.75)" radius={[6, 6, 0, 0]} />
            {hasPrev && <Bar dataKey="Прошлая точка" fill="rgba(138,90,43,.45)" radius={[6, 6, 0, 0]} />}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3 className="mt-6 text-base font-bold">История целиком</h3>
      <div className="mt-2 w-full" style={{ height: 300 }} role="img" aria-label="Линейный график истории цен">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={lineRows} margin={{ top: 12, right: 12, left: 8, bottom: 8 }}>
            <CartesianGrid stroke="rgba(44,107,60,.15)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5c645c" }} tickLine={false} axisLine={{ stroke: "rgba(44,107,60,.2)" }} label={{ value: "дата проверки (Europe/Moscow)", position: "insideBottom", offset: -2, fill: "#3c443c", fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11, fill: "#5c645c" }} tickFormatter={(v) => Number(v).toLocaleString("ru-RU")} tickLine={false} axisLine={false} width={64} label={{ value: "₽", position: "insideTopLeft", offset: -4, fill: "#3c443c", fontSize: 11 }} />
            <Tooltip contentStyle={{ background: "#243028", border: 0, borderRadius: 12, color: "#f7f4ea", fontSize: 13 }} formatter={(value: any, name: any) => [money(value), name]} />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
            {rows.map((r, i) => (
              <Line
                key={r.key}
                type="monotone"
                dataKey={"s" + i}
                name={r.short}
                stroke={r.color}
                strokeWidth={focus && focus !== r.key ? 1 : 2.2}
                strokeOpacity={focus && focus !== r.key ? 0.25 : 1}
                dot={{ r: onePoint ? 6 : 4, fill: r.color, stroke: "#fffcf6", strokeWidth: 1.5 }}
                connectNulls
                isAnimationActive
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="muted mt-2 text-xs leading-relaxed">
        {onePoint ? "Пока по каждой серии одна проверка — точка и есть текущая цена. Линия между датами появится, когда цена изменится. " : ""}
        {HISTORY_NOTE}
      </p>

      {focused && (
        <div className="card mt-4" role="dialog" aria-label={"График " + focused.short}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">{focused.label}</h3>
              <p className="price mt-1 text-2xl">{money(focused.cur)} {unit}</p>
              <p className="text-xs text-muted">Проверено {formatAt(focused.lastAt)}</p>
            </div>
            <button type="button" className="btn-ghost" onClick={() => setFocus(null)}>Закрыть</button>
          </div>
          <div className="table-wrap mt-3">
            <table className="data-table">
              <thead><tr><th>Дата</th><th className="num">Цена</th></tr></thead>
              <tbody>
                {focused.pts.map((p: any) => (
                  <tr key={p.at}>
                    <td>{formatAt(p.at)}</td>
                    <td className="num">{money(pointValue(p, valueKey))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
