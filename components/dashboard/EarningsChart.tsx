"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { EarningsPoint } from "@/lib/mock/overview";

const LIME = "#C6F432";
const GRID = "#2A2A2E";
const AXIS = "#8B8B93";

const dayFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const amountFormatter = new Intl.NumberFormat("en-PK");

const formatDay = (iso: string) => dayFormatter.format(new Date(`${iso}T00:00:00Z`));

function ChartEmpty({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid h-72 w-full place-items-center rounded-lg border border-dashed border-border sm:h-80">
      <div className="flex max-w-xs flex-col items-center gap-1 px-6 text-center">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

export function EarningsChart({ data, currency }: { data: EarningsPoint[]; currency: string }) {
  // FIX: with no earnings the chart drew a flat zero line; say so instead.
  if (data.every((p) => p.amount === 0)) {
    return <ChartEmpty title="No earnings yet" body="Referral bonuses and task rewards will chart here day by day." />;
  }
  return (
    <div className="h-72 w-full sm:h-80" role="img" aria-label="Line chart of daily earnings over the last 30 days">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            <filter id="earnings-glow" x="-10%" y="-50%" width="120%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            stroke={AXIS}
            tick={{ fontSize: 12, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            minTickGap={28}
            tickMargin={10}
          />
          <YAxis
            stroke={AXIS}
            tick={{ fontSize: 12, fill: AXIS }}
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={(v: number) => amountFormatter.format(v)}
          />
          <Tooltip
            cursor={{ stroke: LIME, strokeOpacity: 0.35, strokeDasharray: "4 4" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const value = Number(payload[0].value ?? 0);
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-popover">
                  <p className="text-xs text-muted-foreground">{formatDay(String(label))}</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {currency} {amountFormatter.format(value)}
                  </p>
                </div>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="amount"
            stroke={LIME}
            strokeWidth={2.25}
            dot={false}
            activeDot={{ r: 5, fill: LIME, stroke: "#0B0B0C", strokeWidth: 3 }}
            filter="url(#earnings-glow)"
            animationDuration={900}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
