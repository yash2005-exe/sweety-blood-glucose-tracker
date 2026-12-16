import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate } from '../utils/date.js';
import { HIGH, LOW } from '../utils/glucose.js';

/** Daily average line, with the 70-180 mg/dL band shaded. `readings`: [{date, value}] */
export default function GlucoseChart({ readings }) {
  const byDate = new Map();
  readings.forEach((r) => {
    const entry = byDate.get(r.date) || { sum: 0, n: 0, min: Infinity, max: -Infinity };
    entry.sum += r.value;
    entry.n += 1;
    entry.min = Math.min(entry.min, r.value);
    entry.max = Math.max(entry.max, r.value);
    byDate.set(r.date, entry);
  });
  const data = [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, e]) => ({ date, average: Math.round((e.sum / e.n) * 10) / 10, min: e.min, max: e.max, n: e.n }));

  const peak = Math.max(200, ...data.map((d) => d.max));
  const ticks = [40, 70, 100, 140, 180, 220, 260, 300, 400, 500, 600];
  const top = ticks.find((t) => t >= peak) ?? 600;
  const yTicks = ticks.filter((t) => t <= top);

  return (
    <div className="h-64 w-full" role="img" aria-label="Line chart of daily average glucose">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#EEE7FF" vertical={false} />
          <ReferenceArea y1={LOW} y2={HIGH} fill="#D3F5E5" fillOpacity={0.45} ifOverflow="extendDomain" />
          <XAxis dataKey="date" tickFormatter={(d) => formatDate(d, { day: 'numeric', month: 'short' })} tick={{ fontSize: 12, fill: '#8A83A3' }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis domain={[40, top]} ticks={yTicks} tick={{ fontSize: 12, fill: '#8A83A3' }} tickLine={false} axisLine={false} width={44} />
          <Tooltip
            cursor={{ stroke: '#C4B0FF' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div className="rounded-2xl border border-lilac-100 bg-white px-3.5 py-2.5 text-sm shadow-card">
                  <p className="font-semibold">{formatDate(d.date)}</p>
                  <p className="text-ink-soft">Average <b className="text-ink">{d.average}</b> mg/dL</p>
                  <p className="text-xs text-ink-mute">{d.n} reading{d.n > 1 ? 's' : ''} · {d.min}–{d.max}</p>
                </div>
              );
            }}
          />
          <Line type="monotone" dataKey="average" stroke="#7448DB" strokeWidth={2.5} dot={{ r: 3, fill: '#fff', stroke: '#7448DB', strokeWidth: 2 }} activeDot={{ r: 5, fill: '#E9489A', stroke: '#fff' }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
