"use client";

import * as React from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { GatewayMark } from "@/components/payments/GatewayMark";
import type { AdminGateway } from "@/lib/mock/admin";
import { updateGateways } from "@/app/actions/admin";

const KIND_LABEL: Record<AdminGateway["kind"], string> = {
  wallet: "Mobile wallet",
  bank: "Bank",
  upi: "UPI",
  crypto: "Crypto",
};

export function GatewayGrid({
  initial,
  title = "Withdrawal methods",
  description = "Turn a method off to hide it from withdrawal requests.",
}: {
  initial: AdminGateway[];
  title?: string;
  description?: string;
}) {
  const [gateways, setGateways] = React.useState(initial);
  const enabledCount = gateways.filter((g) => g.enabled).length;

  const toggle = async (id: string, enabled: boolean) => {
    const gateway = gateways.find((g) => g.id === id)!;
    const next = gateways.map((g) => (g.id === id ? { ...g, enabled } : g));

    const result = await updateGateways(
      next.filter((g) => g.enabled).map((g) => g.id),
    );

    if (!result.ok) {
      toast.error("Couldn't update the gateway", { description: result.error });
      return;
    }

    setGateways(next);
    toast(enabled ? `${gateway.name} enabled` : `${gateway.name} disabled`, {
      description: enabled ? "Members can request withdrawals to it again." : "Hidden from the withdrawal form.",
    });
  };

  return (
    <section aria-labelledby="gateways-heading" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="gateways-heading" className="text-base font-semibold text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <p className="shrink-0 text-xs tabular-nums text-muted-foreground">
          <span className="font-semibold text-primary">{enabledCount}</span> of {gateways.length} live
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {gateways.map((g) => {
          const switchId = `gw-${g.id}`;
          return (
            <li
              key={g.id}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-4 transition-colors duration-200",
                g.enabled
                  ? "border-primary/25 bg-[linear-gradient(180deg,rgba(198,244,50,0.06)_0%,#141416_70%)]"
                  : "border-border bg-card/40",
              )}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-lg border bg-background transition-colors",
                  g.enabled ? "border-primary/25" : "border-border",
                )}
              >
                <GatewayMark id={g.id} size={22} muted={!g.enabled} />
              </span>
              <div className="min-w-0 flex-1">
                <label htmlFor={switchId} className="block cursor-pointer truncate text-sm font-semibold text-foreground">
                  {g.name}
                </label>
                <p id={`${switchId}-meta`} className="truncate text-xs text-muted-foreground">
                  {g.region} · {KIND_LABEL[g.kind]}
                  {g.enabled ? " · Available" : " · Hidden"}
                </p>
              </div>
              <Switch
                id={switchId}
                checked={g.enabled}
                onCheckedChange={(v) => void toggle(g.id, v)}
                aria-describedby={`${switchId}-meta`}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
