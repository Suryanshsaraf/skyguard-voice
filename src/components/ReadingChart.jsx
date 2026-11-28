import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function Tip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 text-[11px] shadow-xl">
      <p className="num text-muted-foreground">{label}</p>
      <p className="num text-foreground">
        {Number(payload[0].value).toFixed(1)} {unit}
      </p>
    </div>
  );
}

export default function ReadingChart({ title, unit, color, points = [], dots = [], height = 168 }) {
  const gradientId = `reading-${useId().replace(/:/g, "")}`;
  const latest = points.length ? points[points.length - 1].value : null;

  return (
    <div className="panel p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="eyebrow">{title}</p>
        <p className="num text-sm text-foreground">
          {latest == null ? "—" : Number(latest).toFixed(1)}
          <span className="ml-1 text-[10px] text-muted-foreground">{unit}</span>
        </p>
      </div>
      <div style={{ height }} className="mt-3">
        {points.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">No telemetry yet</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                minTickGap={30}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                width={46}
              />
              <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: "hsl(var(--border))" }} />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={1.6}
                fill={`url(#${gradientId})`}
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0 }}
                isAnimationActive={false}
              />
              {dots.map((dot) => (
                <ReferenceDot
                  key={`${dot.label}-${dot.value}`}
                  x={dot.label}
                  y={dot.value}
                  r={4}
                  fill="#fb7185"
                  stroke="hsl(var(--background))"
                  strokeWidth={1.5}
                  ifOverflow="extendDomain"
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}