"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { RevenuePoint } from "@/lib/mock/admin";

const LIME = "#C6F432";
const PAYOUT = "#A1A1AA";
const GRID = "#2A2A2E";
const AXIS = "#8B8B93";

const weekFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const full = new Intl.NumberFormat("en-PK");
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

const formatWeek = (iso: string) => weekFormatter.format(new Date(`${iso}T00:00:00Z`));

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

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  // FIX: with no deposits or payouts the chart drew flat zero lines; say so instead.
  if (data.every((p) => p.revenue === 0 && p.payouts === 0)) {
    return <ChartEmpty title="No revenue yet" body="Verified deposits and payouts will chart here week by week." />;
  }
  return (
    <div className="h-72 w-full sm:h-80" role="img" aria-label="Area chart comparing weekly revenue and payouts over 12 weeks">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -4 }}>
          <defs>
            <linearGradient id="rev-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={LIME} stopOpacity={0.35} />
              <stop offset="100%" stopColor={LIME} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="pay-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={PAYOUT} stopOpacity={0.18} />
              <stop offset="100%" stopColor={PAYOUT} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="week"
            tickFormatter={formatWeek}
            tick={{ fontSize: 12, fill: AXIS }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            minTickGap={24}
            tickMargin={10}
          />
          <YAxis
            tick={{ fontSize: 12, fill: AXIS }}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v: number) => compact.format(v)}
          />
          <Tooltip
            cursor={{ stroke: LIME, strokeOpacity: 0.3, strokeDasharray: "4 4" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const revenue = Number(payload.find((p) => p.dataKey === "revenue")?.value ?? 0);
              const payouts = Number(payload.find((p) => p.dataKey === "payouts")?.value ?? 0);
              return (
                <div className="min-w-44 rounded-lg border border-border bg-popover px-3 py-3 shadow-popover">
                  <p className="mb-2 text-xs text-muted-foreground">Week of {formatWeek(String(label))}</p>
                  <p className="flex items-center justify-between gap-4 text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="size-2 rounded-full" style={{ background: LIME }} />
                      Revenue
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">{full.format(revenue)}</span>
                  </p>
                  <p className="mt-1 flex items-center justify-between gap-4 text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className="size-2 rounded-full" style={{ background: PAYOUT }} />
                      Payouts
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">{full.format(payouts)}</span>
                  </p>
                  <p className="mt-2 flex items-center justify-between gap-4 border-t border-border pt-2 text-xs">
                    <span className="text-muted-foreground">Margin</span>
                    <span className="font-semibold tabular-nums text-primary">{full.format(revenue - payouts)}</span>
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="payouts"
            stroke={PAYOUT}
            strokeWidth={1.75}
            fill="url(#pay-fill)"
            activeDot={{ r: 4, fill: PAYOUT, stroke: "#0B0B0C", strokeWidth: 2 }}
            animationDuration={900}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke={LIME}
            strokeWidth={2.25}
            fill="url(#rev-fill)"
            activeDot={{ r: 5, fill: LIME, stroke: "#0B0B0C", strokeWidth: 3 }}
            animationDuration={900}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
