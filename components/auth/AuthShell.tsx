import * as React from "react";

import { Logo } from "@/components/brand/Logo";
import { GatewayMark, type GatewayId } from "@/components/payments/GatewayMark";
import { Spotlight } from "@/components/landing/Spotlight";

/** Split auth layout: form on the left, brand illustration on the right (desktop only). */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main id="main" className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <Logo />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-8 text-center text-sm text-muted-foreground">{footer}</div> : null}
        </div>
      </main>
      <BrandPanel />
    </div>
  );
}

const PAY_WITH: GatewayId[] = ["jazzcash", "easypaisa", "upi", "binance"];

/* Node layout for the decorative binary tree: [x, y, active]. */
const NODES: [number, number, boolean][] = [
  [200, 60, true],
  [110, 150, true],
  [290, 150, true],
  [60, 240, true],
  [160, 240, false],
  [240, 240, true],
  [340, 240, true],
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
];

function BrandPanel() {
  return (
    <aside
      aria-hidden
      className="relative hidden overflow-hidden border-l border-border bg-[#0D0D0F] lg:flex lg:flex-col lg:justify-between lg:p-12"
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      <Spotlight className="-top-32 left-10" />

      <div className="relative">
        <p className="text-sm font-semibold text-primary">Premium membership</p>
        <p className="mt-3 max-w-md text-3xl font-semibold leading-tight tracking-tight text-foreground">
          Your network grows. <span className="text-primary">So do your earnings.</span>
        </p>
      </div>

      {/* Illustration: binary team tree with bonus chips */}
      <div className="relative mx-auto w-full max-w-md">
        <svg viewBox="0 0 400 290" className="w-full">
          {EDGES.map(([a, b]) => {
            const [x1, y1] = NODES[a];
            const [x2, y2, active] = NODES[b];
            const mid = (y1 + y2) / 2;
            return (
              <path
                key={`${a}-${b}`}
                d={`M ${x1} ${y1 + 22} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2 - 20}`}
                fill="none"
                stroke={active ? "#C6F432" : "#3A3A40"}
                strokeOpacity={active ? 0.5 : 1}
                strokeWidth="1.5"
                strokeDasharray={active ? undefined : "4 5"}
              />
            );
          })}
          {NODES.map(([x, y, active], i) => (
            <g key={i}>
              {i === 0 && <circle cx={x} cy={y} r="34" fill="#C6F432" opacity="0.12" />}
              <circle
                cx={x}
                cy={y}
                r={i === 0 ? 24 : 18}
                fill={i === 0 ? "#1C220C" : "#141416"}
                stroke={active ? "#C6F432" : "#4A4A50"}
                strokeWidth={i === 0 ? 3 : 2}
              />
              <text
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize={i === 0 ? 13 : 11}
                fontWeight="600"
                fill={i === 0 ? "#C6F432" : active ? "#FFFFFF" : "#8B8B93"}
                fontFamily="var(--font-inter), sans-serif"
              >
                {i === 0 ? "YOU" : ["BA", "SM", "HI", "FN", "UT", "ZH"][i - 1]}
              </text>
            </g>
          ))}
        </svg>

        <div className="absolute -left-2 top-[34%] rounded-xl border border-border bg-popover/90 px-4 py-3 shadow-popover backdrop-blur">
          <p className="text-xs text-muted-foreground">L1 referral bonus</p>
          <p className="text-sm font-semibold tabular-nums text-primary">+PKR 200</p>
        </div>
        <div className="absolute -right-2 top-[8%] rounded-xl border border-border bg-popover/90 px-4 py-3 shadow-popover backdrop-blur">
          <p className="text-xs text-muted-foreground">Pair match bonus</p>
          <p className="text-sm font-semibold tabular-nums text-primary">+PKR 300</p>
        </div>
      </div>

      <div className="relative flex items-center justify-between gap-6">
        <p className="text-sm text-muted-foreground">Activate with</p>
        <div className="flex items-center gap-4">
          {PAY_WITH.map((id) => (
            <GatewayMark key={id} id={id} size={22} />
          ))}
        </div>
      </div>
    </aside>
  );
}
