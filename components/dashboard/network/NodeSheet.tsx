"use client";

import * as React from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { countActive, countDescendants, type NetworkNode } from "@/lib/network";

const amountFormatter = new Intl.NumberFormat("en-PK");
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function NodeSheet({
  node,
  pairBonus,
  onOpenChange,
}: {
  node: NetworkNode | null;
  pairBonus: number;
  onOpenChange: (open: boolean) => void;
}) {
  // Keep the last node rendered while the sheet animates out.
  const [shown, setShown] = React.useState<NetworkNode | null>(node);
  React.useEffect(() => {
    if (node) setShown(node);
  }, [node]);

  return (
    <Sheet open={Boolean(node)} onOpenChange={onOpenChange}>
      <SheetContent side="right" showClose className="w-[400px] max-w-[92vw] border-border bg-popover">
        {shown ? <NodeDetails node={shown} pairBonus={pairBonus} /> : <SheetTitle className="sr-only">Member details</SheetTitle>}
      </SheetContent>
    </Sheet>
  );
}

function NodeDetails({ node, pairBonus }: { node: NetworkNode; pairBonus: number }) {
  const leftTeam = node.left ? 1 + countDescendants(node.left) : 0;
  const rightTeam = node.right ? 1 + countDescendants(node.right) : 0;
  const activeInTeam = countActive(node) - (node.active ? 1 : 0);
  const pairMatched = Boolean(node.left?.active && node.right?.active);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(node.referralCode);
      toast.success("Referral code copied", { description: node.referralCode });
    } catch {
      toast.error("Couldn't copy the code", { description: node.referralCode });
    }
  };

  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Level", value: node.isYou ? "You (root)" : `L${node.level}` },
    { label: "Leg", value: node.leg === "root" ? "—" : node.leg === "left" ? "Left" : "Right" },
    { label: "Joined", value: dateFormatter.format(new Date(`${node.joined}T00:00:00Z`)) },
    { label: "Sponsor", value: node.sponsor ?? "—" },
    { label: "Left team", value: leftTeam },
    { label: "Right team", value: rightTeam },
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-border px-6 pb-6 pt-10">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-40",
            node.active
              ? "bg-[radial-gradient(60%_100%_at_30%_0%,rgba(198,244,50,0.16),transparent_70%)]"
              : "bg-[radial-gradient(60%_100%_at_30%_0%,rgba(255,255,255,0.05),transparent_70%)]",
          )}
        />
        <div className="relative flex items-center gap-4">
          <span
            className={cn(
              "grid size-16 shrink-0 place-items-center rounded-full text-xl font-semibold",
              node.isYou
                ? "bg-[#1C220C] text-primary ring-[3px] ring-primary shadow-glow"
                : node.active
                  ? "bg-card text-foreground ring-2 ring-primary"
                  : "bg-card text-muted-foreground ring-2 ring-[#4A4A50]",
            )}
          >
            {initials(node.name)}
          </span>
          <div className="min-w-0">
            <SheetTitle className="truncate text-xl tracking-tight text-foreground">{node.name}</SheetTitle>
            <SheetDescription className="mt-1 font-mono text-xs">{node.id}</SheetDescription>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant={node.active ? "success" : "muted"} dot>
                {node.active ? "Active" : "Inactive"}
              </Badge>
              {node.isYou && <Badge variant="default">You</Badge>}
            </div>
          </div>
        </div>
      </div>

      {/* Earnings */}
      <div className="grid grid-cols-2 gap-px border-b border-border bg-border">
        <div className="bg-popover px-6 py-5">
          <p className="text-xs text-muted-foreground">Earnings</p>
          <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-foreground">
            <span className="mr-1 text-xs font-medium text-muted-foreground">PKR</span>
            {amountFormatter.format(node.earnings)}
          </p>
        </div>
        <div className="bg-popover px-6 py-5">
          <p className="text-xs text-muted-foreground">Active in team</p>
          <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-foreground">
            {activeInTeam}
            <span className="ml-1 text-xs font-medium text-muted-foreground">/ {leftTeam + rightTeam}</span>
          </p>
        </div>
      </div>

      {/* Facts */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-6 py-6">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd className="mt-1 truncate text-sm font-medium tabular-nums text-foreground">{f.value}</dd>
          </div>
        ))}
      </dl>

      {/* Pair match */}
      <div className="mx-6 rounded-lg border border-border bg-card/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-foreground">Pair match bonus</p>
          <Badge variant={pairMatched ? "success" : "muted"}>{pairMatched ? "Matched" : "Open"}</Badge>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {pairMatched
            ? `Both legs have an active member, so PKR ${amountFormatter.format(pairBonus)} has been paid out for this pair.`
            : !node.left && !node.right
              ? "No members placed under this account yet."
              : `Needs an active member on both the left and right leg to pay PKR ${amountFormatter.format(pairBonus)}.`}
        </p>
      </div>

      <div className="mt-auto flex gap-2 border-t border-border p-6">
        <Button variant="outline" className="flex-1" onClick={copyCode}>
          <Copy />
          Copy referral code
        </Button>
      </div>
    </div>
  );
}
