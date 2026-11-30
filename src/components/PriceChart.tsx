import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate, HISTORY_NOTE, money, pointValue } from "../lib/format";

const COLORS = ["#2c6b3c", "#b8860b", "#3d6b8a", "#8a3d5c", "#5c645c", "#4a8a3d", "#8a5a2b", "#2f5d8a", "#6b3c8a", "#2c6b6b"];

export type ChartSeries = { label: string; points: any[]; color?: string };

export default function PriceChart({
  series,
  valueKey,
  aria,
}: {
  series: ChartSeries[];
  valueKey?: string;
  aria?: string;
}) {
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const { rows, keys, onePoint } = useMemo(() => {
    const map = new Map<number, any>();
    const keys: string[] = [];
    let n = 0;
    (series || []).forEach((s, i) => {
      const key = `s${i}`;
      keys.push(s.label);
      (s.points || []).forEach((p) => {
        const y = pointValue(p, valueKey);
        if (!p.at || y == null) return;
        n += 1;
        const t = new Date(p.at).getTime();
        const row = map.get(t) || { t, label: formatDate(p.at) };
        row[key] = y;
        map.set(t, row);
      });
    });
    const rows = Array.from(map.values()).sort((a, b) => a.t - b.t);
    const visibleSeries = (series || []).filter((s) => (s.points || []).some((p) => pointValue(p, valueKey) != null));
    const onePoint = n <= visibleSeries.length;
    return { rows, keys, onePoint };
  }, [series, valueKey]);

  if (!rows.length) return <p className="muted text-sm">Нет точек для графика.</p>;

  return (
    <div className="mt-3">
      <div className="w-full" style={{ height: 260 + series.length * 22 }} role="img" aria-label={aria || "График цен"}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 12, right: 12, left: 8, bottom: 8 }}>
            <CartesianGrid stroke="rgba(44,107,60,.15)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#5c645c" }} tickLine={false} axisLine={{ stroke: "rgba(44,107,60,.2)" }} label={{ value: "дата проверки (Europe/Moscow)", position: "insideBottom", offset: -2, fill: "#3c443c", fontSize: 11 }} />
            <YAxis
              tick={{ fontSize: 11, fill: "#5c645c" }}
              tickFormatter={(v) => Number(v).toLocaleString("ru-RU")}
              tickLine={false}
              axisLine={false}
              width={64}
              domain={["auto", "auto"]}
              label={{ value: "₽", position: "insideTopLeft", offset: -4, fill: "#3c443c", fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{ background: "#243028", border: 0, borderRadius: 12, color: "#f7f4ea", fontSize: 13 }}
              labelStyle={{ color: "#dcead9", fontWeight: 700, marginBottom: 4 }}
              formatter={(value: any, name: any) => [money(value), name]}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
              onClick={(e) => {
                const key = String(e.value);
                setHidden((h) => ({ ...h, [key]: !h[key] }));
              }}
            />
            {series.map((s, i) => (
              <Line
                key={s.label}
                type="monotone"
                dataKey={`s${i}`}
                name={s.label}
                stroke={s.color || COLORS[i % COLORS.length]}
                strokeWidth={2.2}
                dot={{ r: onePoint ? 6 : 4, fill: s.color || COLORS[i % COLORS.length], stroke: "#fffcf6", strokeWidth: 1.5 }}
                activeDot={{ r: 7 }}
                connectNulls
                hide={!!hidden[s.label]}
                isAnimationActive
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="muted mt-2 text-xs leading-relaxed">
        {onePoint
          ? "Пока по каждой серии одна проверка — точка на графике это и есть текущая цена. Линия между датами появится со второй съёмки. "
          : ""}
        {HISTORY_NOTE} Нажмите пункт легенды, чтобы скрыть или показать серию.
      </p>
    </div>
  );
}
