import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function Tip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-[11px] shadow-md">
      <p className="num text-muted-foreground">{label}</p>
      <p className="num font-medium text-foreground">
        {Number(payload[0].value).toFixed(1)} {unit}
      </p>
    </div>
  );
}

export default function ReadingChart({ title, unit, color = "hsl(var(--chart-pressure))", points = [], dots = [], height = 168 }) {
  const gradientId = `reading-${useId().replace(/:/g, "")}`;
  const latest = points.length ? points[points.length - 1].value : null;

  return (
    <div className="panel p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="eyebrow">{title}</p>
        <p className="num text-sm font-medium text-foreground">
          {latest == null ? "—" : Number(latest).toFixed(1)}
          <span className="ml-1 text-[10px] font-normal text-muted-foreground">{unit}</span>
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
                  <stop offset="0%" stopColor={color} stopOpacity={0.3} />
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
              <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: "hsl(var(--border-strong))" }} />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={1.8}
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
                  fill="hsl(var(--chart-flag))"
                  stroke="hsl(var(--card))"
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
