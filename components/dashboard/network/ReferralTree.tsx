"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { ChevronUp, ChevronsDownUp, ChevronsUpDown, Copy, Maximize2, UserPlus, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import DotGrid from "@/components/react-bits/DotGrid";
import { countReferralNodes, type ReferralNode } from "@/lib/network";

/* ------------------------------- Geometry -------------------------------- */

const NODE_W = 148;

/** Width of each card plus the gap between siblings. */
const SLOT_W = NODE_W + 18;
const LEVEL_GAP = 150;
const PAD_X = 48;
const PAD_TOP = 56;
const AVATAR = 46;
const ROOT_AVATAR = 62;
const LABEL_BLOCK = 62; // gap + name + "n directs" + earnings under the avatar

const MIN_ZOOM = 0.03;
const READABLE_MIN = 0.22;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.2;

type PlacedNode = {
  node: ReferralNode;
  x: number;
  y: number;
  parentId: string | null;
};

type Layout = { placed: PlacedNode[]; width: number; height: number };

/**
 * Tidy tree for an unlimited number of children: each subtree is as wide as the
 * widest generation inside it, siblings sit side by side and a parent is centred
 * over its children. Collapsed subtrees are not measured, so the canvas closes up.
 */
function layout(root: ReferralNode, collapsed: Set<string>): Layout {
  const widths = new Map<string, number>();

  const measure = (node: ReferralNode): number => {
    const cached = widths.get(node.id);
    if (cached !== undefined) return cached;
    const kids = collapsed.has(node.id) ? [] : node.children;
    const width =
      kids.length === 0
        ? SLOT_W
        : Math.max(SLOT_W, kids.reduce((sum, kid) => sum + measure(kid), 0));
    widths.set(node.id, width);
    return width;
  };

  const placed: PlacedNode[] = [];
  let maxLevel = 0;

  const walk = (node: ReferralNode, left: number, parentId: string | null) => {
    const width = measure(node);
    const x = left + width / 2;
    placed.push({ node, x: PAD_X + x, y: PAD_TOP + node.level * LEVEL_GAP, parentId });
    maxLevel = Math.max(maxLevel, node.level);

    const kids = collapsed.has(node.id) ? [] : node.children;
    let cursor = left;
    for (const kid of kids) {
      walk(kid, cursor, node.id);
      cursor += measure(kid);
    }
  };

  walk(root, 0, null);

  return {
    placed,
    width: Math.max(SLOT_W, measure(root)) + PAD_X * 2,
    height: PAD_TOP + maxLevel * LEVEL_GAP + AVATAR + LABEL_BLOCK + 28,
  };
}

const avatarSize = (node: ReferralNode) => (node.isYou ? ROOT_AVATAR : AVATAR);

function edgePath(from: PlacedNode, to: PlacedNode, compact: boolean) {
  // Start below the name/earnings labels so the connector never crosses text.
  const startY = from.y + avatarSize(from.node) + (compact ? 8 : LABEL_BLOCK - 2);
  const endY = to.y - 4;
  const midY = (startY + endY) / 2;
  return `M ${from.x} ${startY} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${endY}`;
}

/** Open the first two levels; deeper branches start collapsed. */
function defaultCollapsed(root: ReferralNode): Set<string> {
  const ids = new Set<string>();
  const walk = (node: ReferralNode) => {
    if (node.level >= 2 && node.children.length > 0) ids.add(node.id);
    node.children.forEach(walk);
  };
  walk(root);
  return ids;
}

/* ------------------------------- Component ------------------------------- */

export function ReferralTree({ root, totalTeam }: { root: ReferralNode; totalTeam: number }) {
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => defaultCollapsed(root));
  const { placed, width, height } = React.useMemo(() => layout(root, collapsed), [root, collapsed]);
  const byId = React.useMemo(() => new Map(placed.map((placedNode) => [placedNode.node.id, placedNode])), [placed]);

  const [selected, setSelected] = React.useState<ReferralNode | null>(null);
  const [zoomLabel, setZoomLabel] = React.useState(100);
  const [compact, setCompact] = React.useState(false);

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const draggingRef = React.useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);

  useMotionValueEvent(scale, "change", (value) => {
    setZoomLabel(Math.round(value * 100));
    setCompact(value < 0.45);
  });

  const shownCount = Math.max(0, countReferralNodes(root) - 1);
  const capped = totalTeam > shownCount;

  /* ---------------------------- Pan & zoom ---------------------------- */

  const fit = React.useCallback(
    (instant = false) => {
      const el = viewportRef.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const natural = Math.min((box.width - 32) / width, (box.height - 32) / height);
      // A very large tree would otherwise "fit" at ~5%, which looks like nothing
      // happened. Keep it legible and let the member pan/collapse instead.
      const target = Math.min(1, Math.max(MIN_ZOOM, natural, READABLE_MIN));
      const scaledHeight = height * target;
      const topAlignY = scaledHeight > box.height - 32 ? (scaledHeight - box.height) / 2 + 16 : 0;
      const opts = instant ? { duration: 0 } : { duration: 0.45, ease: [0.32, 0.72, 0, 1] as const };
      animate(scale, target, opts);
      animate(x, 0, opts);
      animate(y, topAlignY, opts);
    },
    [scale, x, y, width, height],
  );

  const zoomBy = React.useCallback(
    (delta: number) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(scale.get() + delta).toFixed(2)));
      animate(scale, next, { duration: 0.25, ease: "easeOut" });
    },
    [scale],
  );

  React.useLayoutEffect(() => {
    fit(true);
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => fit(true));
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      scale.set(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale.get() * (1 - event.deltaY * 0.002))));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [scale]);

  /* ------------------------------ Actions ----------------------------- */

  const toggle = (id: string) =>
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const collapseAll = () =>
    setCollapsed(new Set(placed.filter((entry) => entry.node.level === 1 && entry.node.children.length > 0).map((entry) => entry.node.id)));
  const expandAll = () => setCollapsed(new Set());

  const openNode = (node: ReferralNode) => {
    if (draggingRef.current) return;
    setSelected(node);
  };

  /* ------------------------------- Render ----------------------------- */

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="size-3.5 rounded-full bg-primary/20 ring-2 ring-primary shadow-glow-sm" />
                You
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3.5 rounded-full bg-card ring-2 ring-primary" />
                Active
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3.5 rounded-full bg-card ring-2 ring-[#4A4A50]" />
                Inactive
              </li>
              {capped ? (
                <li className="text-xs tabular-nums">
                  Showing {shownCount.toLocaleString("en-PK")} of {totalTeam.toLocaleString("en-PK")}
                </li>
              ) : null}
            </ul>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9"
                onClick={collapsed.size ? expandAll : collapseAll}
              >
                {collapsed.size ? <ChevronsUpDown /> : <ChevronsDownUp />}
                {collapsed.size ? "Expand all" : "Collapse all"}
              </Button>

              <div className="flex items-center rounded-lg border border-border bg-card p-1">
                <ControlButton label="Zoom out" onClick={() => zoomBy(-ZOOM_STEP)}>
                  <ZoomOut />
                </ControlButton>
                <span aria-live="polite" className="w-12 text-center text-xs font-medium tabular-nums text-muted-foreground">
                  {zoomLabel}%
                </span>
                <ControlButton label="Zoom in" onClick={() => zoomBy(ZOOM_STEP)}>
                  <ZoomIn />
                </ControlButton>
                <span aria-hidden className="mx-1 h-5 w-px bg-border" />
                <ControlButton label="Fit to screen" onClick={() => fit()}>
                  <Maximize2 />
                </ControlButton>
              </div>
            </div>
          </div>

          <div
            ref={viewportRef}
            onDoubleClick={() => fit()}
            className="relative h-[min(72dvh,780px)] min-h-[440px] cursor-grab touch-none overflow-hidden rounded-xl border border-border bg-[radial-gradient(80%_60%_at_50%_0%,rgba(198,244,50,0.06),transparent_70%),#0B0B0C] active:cursor-grabbing"
          >
            <DotGrid
              className="pointer-events-none absolute inset-0"
              dotSize={2}
              gap={26}
              baseColor="#2A2A2E"
              activeColor="#C6F432"
              proximity={120}
            />

            <motion.div
              drag
              dragMomentum={false}
              onDragStart={() => {
                draggingRef.current = true;
              }}
              onDragEnd={() => {
                requestAnimationFrame(() => {
                  draggingRef.current = false;
                });
              }}
              style={{
                x,
                y,
                scale,
                width,
                height,
                marginLeft: -width / 2,
                marginTop: -height / 2,
              }}
              className="absolute left-1/2 top-1/2"
            >
              <svg
                aria-hidden
                width={width}
                height={height}
                className="pointer-events-none absolute inset-0 overflow-visible"
              >
                <AnimatePresence>
                  {placed.map((entry) => {
                    if (!entry.parentId) return null;
                    const parent = byId.get(entry.parentId);
                    if (!parent) return null;
                    return (
                      <motion.path
                        key={`edge-${entry.node.id}`}
                        d={edgePath(parent, entry, compact)}
                        fill="none"
                        stroke={entry.node.active ? "#C6F432" : "#3A3A40"}
                        strokeOpacity={entry.node.active ? 0.45 : 1}
                        strokeWidth={1.5}
                        strokeDasharray={entry.node.active ? undefined : "4 5"}
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        exit={{ pathLength: 0, opacity: 0, transition: { duration: 0.18 } }}
                        transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                      />
                    );
                  })}
                </AnimatePresence>
              </svg>

              <AnimatePresence>
                {placed.map((entry) => (
                  <ReferralCard
                    key={entry.node.id}
                    placed={entry}
                    compact={compact}
                    collapsed={collapsed.has(entry.node.id)}
                    selected={selected?.id === entry.node.id}
                    onOpen={() => openNode(entry.node)}
                    onToggle={() => toggle(entry.node.id)}
                  />
                ))}
              </AnimatePresence>
            </motion.div>

            <p className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full border border-border bg-background/80 px-3 py-1 text-xs text-muted-foreground backdrop-blur sm:block">
              Everyone you referred · Click a member for details · Ctrl + scroll to zoom · Double-click to fit
            </p>

            {root.children.length === 0 && (
              <div className="absolute inset-x-4 bottom-16 mx-auto max-w-sm rounded-xl border border-border bg-popover/90 shadow-popover backdrop-blur">
                <EmptyState
                  className="py-8"
                  icon={<UserPlus />}
                  title="Your team starts with you"
                  description="Share your invite link. Everyone who joins through it appears here as your direct referral."
                  action={
                    <Button
                      size="sm"
                      onClick={async () => {
                        const link = `${window.location.origin}/register?ref=${root.referralCode}`;
                        try {
                          await navigator.clipboard.writeText(link);
                          toast.success("Invite link copied", { description: link });
                        } catch {
                          toast.error("Couldn't copy the link", { description: link });
                        }
                      }}
                    >
                      Copy invite link
                    </Button>
                  }
                />
              </div>
            )}
          </div>
        </div>

        <ReferralSheet node={selected} onOpenChange={(open) => !open && setSelected(null)} />
      </TooltipProvider>
    </MotionConfig>
  );
}

/* -------------------------------- Pieces --------------------------------- */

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

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={onClick}
          className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-4"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function ReferralCard({
  placed,
  compact,
  collapsed,
  selected,
  onOpen,
  onToggle,
}: {
  placed: PlacedNode;
  compact: boolean;
  collapsed: boolean;
  selected: boolean;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const { node, x, y } = placed;
  const size = avatarSize(node);
  const hasChildren = node.children.length > 0;

  return (
    <motion.div
      className="absolute flex w-[148px] flex-col items-center"
      style={{ left: x - NODE_W / 2, top: y }}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.14 } }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${node.isYou ? "You" : node.name}, ${node.directs} direct referrals`}
        className={cn(
          "group flex w-full flex-col items-center rounded-xl px-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary",
          compact ? "gap-0" : "gap-1.5",
          selected && "bg-primary/5",
        )}
      >
        <span
          className={cn(
            "grid shrink-0 place-items-center rounded-full font-semibold transition-shadow",
            node.isYou
              ? "bg-[#1C220C] text-primary ring-[3px] ring-primary shadow-glow"
              : node.active
                ? "bg-card text-foreground ring-2 ring-primary group-hover:shadow-glow-sm"
                : "bg-card text-muted-foreground ring-2 ring-[#4A4A50]",
          )}
          style={{ width: size, height: size, fontSize: size / 3.2 }}
        >
          {initials(node.name)}
        </span>

        {!compact && (
          <>
            <span
              className={cn(
                "w-full truncate text-center text-xs font-medium leading-tight",
                node.active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {node.isYou ? "You" : node.name}
            </span>
            <span className="text-[11px] leading-tight text-muted-foreground">
              {node.directs === 0 ? "No team yet" : `${node.directs} direct${node.directs === 1 ? "" : "s"}`}
            </span>
            {node.earnings > 0 && (
              <span className="text-[11px] font-medium leading-tight tabular-nums text-primary">
                PKR {amountFormatter.format(node.earnings)}
              </span>
            )}
          </>
        )}
      </button>

      {hasChildren && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
          aria-label={collapsed ? `Show ${node.children.length} members` : "Hide team"}
          className="mt-1 grid h-6 min-w-6 place-items-center rounded-full border border-border bg-card px-1.5 text-[10px] font-semibold tabular-nums text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          {collapsed ? node.children.length : <ChevronUp className="size-3" />}
        </button>
      )}
    </motion.div>
  );
}

function ReferralSheet({ node, onOpenChange }: { node: ReferralNode | null; onOpenChange: (open: boolean) => void }) {
  const [shown, setShown] = React.useState<ReferralNode | null>(node);
  React.useEffect(() => {
    if (node) setShown(node);
  }, [node]);

  const copyCode = async () => {
    if (!shown) return;
    try {
      await navigator.clipboard.writeText(shown.referralCode);
      toast.success("Referral code copied", { description: shown.referralCode });
    } catch {
      toast.error("Couldn't copy the code", { description: shown.referralCode });
    }
  };

  return (
    <Sheet open={Boolean(node)} onOpenChange={onOpenChange}>
      <SheetContent side="right" showClose className="w-[400px] max-w-[92vw] border-border bg-popover">
        {shown ? (
          <div className="flex h-full flex-col overflow-y-auto">
            <div className="relative overflow-hidden border-b border-border px-6 pb-6 pt-10">
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 h-40",
                  shown.active
                    ? "bg-[radial-gradient(60%_100%_at_30%_0%,rgba(198,244,50,0.16),transparent_70%)]"
                    : "bg-[radial-gradient(60%_100%_at_30%_0%,rgba(255,255,255,0.05),transparent_70%)]",
                )}
              />
              <div className="relative flex items-center gap-4">
                <span
                  className={cn(
                    "grid size-16 shrink-0 place-items-center rounded-full text-xl font-semibold",
                    shown.isYou
                      ? "bg-[#1C220C] text-primary ring-[3px] ring-primary shadow-glow"
                      : shown.active
                        ? "bg-card text-foreground ring-2 ring-primary"
                        : "bg-card text-muted-foreground ring-2 ring-[#4A4A50]",
                  )}
                >
                  {initials(shown.name)}
                </span>
                <div className="min-w-0">
                  <SheetTitle className="truncate text-xl tracking-tight text-foreground">{shown.name}</SheetTitle>
                  <SheetDescription className="mt-1 font-mono text-xs">{shown.id}</SheetDescription>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant={shown.active ? "success" : "muted"} dot>
                      {shown.active ? "Active" : "Inactive"}
                    </Badge>
                    {shown.isYou && <Badge variant="default">You</Badge>}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-px border-b border-border bg-border">
              <div className="bg-popover px-6 py-5">
                <p className="text-xs text-muted-foreground">Earnings</p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-foreground">
                  <span className="mr-1 text-xs font-medium text-muted-foreground">PKR</span>
                  {amountFormatter.format(shown.earnings)}
                </p>
              </div>
              <div className="bg-popover px-6 py-5">
                <p className="text-xs text-muted-foreground">Direct referrals</p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-foreground">
                  {shown.directs}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-6 py-6">
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Level</dt>
                <dd className="mt-1 truncate text-sm font-medium tabular-nums text-foreground">
                  {shown.isYou ? "You (root)" : `L${shown.level}`}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Joined</dt>
                <dd className="mt-1 truncate text-sm font-medium tabular-nums text-foreground">
                  {dateFormatter.format(new Date(`${shown.joined}T00:00:00Z`))}
                </dd>
              </div>
              <div className="col-span-2 min-w-0">
                <dt className="text-xs text-muted-foreground">Sponsor</dt>
                <dd className="mt-1 truncate text-sm font-medium text-foreground">{shown.sponsor ?? "—"}</dd>
              </div>
            </dl>

            <div className="mt-auto flex gap-2 border-t border-border p-6">
              <Button variant="outline" className="flex-1" onClick={copyCode}>
                <Copy />
                Copy referral code
              </Button>
            </div>
          </div>
        ) : (
          <SheetTitle className="sr-only">Member details</SheetTitle>
        )}
      </SheetContent>
    </Sheet>
  );
}
