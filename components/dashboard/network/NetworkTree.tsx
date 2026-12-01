"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { ChevronsDownUp, ChevronsUpDown, Maximize2, Minus, Plus, UserPlus, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import DotGrid from "@/components/react-bits/DotGrid";
import { NodeSheet } from "@/components/dashboard/network/NodeSheet";
import { countDescendants, type NetworkNode } from "@/lib/network";

/* ------------------------------- Geometry -------------------------------- */

const LEAF_GAP = 96;
const LEVEL_GAP = 150;
const PAD_X = 56;
const PAD_TOP = 64;
const AVATAR = 52;
const ROOT_AVATAR = 68;
const LABEL_BLOCK = 50; // gap + name + earnings under the avatar

const MIN_ZOOM = 0.08;
const READABLE_MIN = 0.22;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.2;

type PlacedNode = {
  node: NetworkNode;
  x: number;
  y: number;
  parentId: string | null;
  ancestors: string[];
};

type Layout = { placed: PlacedNode[]; width: number; height: number };

/**
 * Tidy tree layout: every leaf takes one slot and a parent sits over the middle
 * of its children, so the canvas is as wide as the real tree instead of 2^depth.
 * A collapsed subtree is not measured, so the rest of the tree closes up.
 */
function layout(root: NetworkNode, collapsed: Set<string>): Layout {
  const placed: PlacedNode[] = [];
  let nextLeaf = 0;
  let maxLevel = 0;

  const walk = (node: NetworkNode, parent: NetworkNode | null, ancestors: string[]): number => {
    maxLevel = Math.max(maxLevel, node.level);
    const kids = collapsed.has(node.id)
      ? []
      : ([node.left, node.right].filter(Boolean) as NetworkNode[]);

    let x: number;
    if (kids.length === 0) {
      x = nextLeaf * LEAF_GAP;
      nextLeaf += 1;
    } else {
      const xs = kids.map((kid) => walk(kid, node, [...ancestors, node.id]));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }

    placed.push({
      node,
      x: PAD_X + x,
      y: PAD_TOP + node.level * LEVEL_GAP,
      parentId: parent?.id ?? null,
      ancestors,
    });
    return x;
  };

  walk(root, null, []);

  return {
    placed,
    width: Math.max(1, nextLeaf) * LEAF_GAP + PAD_X * 2,
    height: PAD_TOP + maxLevel * LEVEL_GAP + AVATAR + LABEL_BLOCK + 40,
  };
}

const avatarSize = (n: NetworkNode) => (n.isYou ? ROOT_AVATAR : AVATAR);

function edgePath(from: PlacedNode, to: PlacedNode, compact: boolean) {
  const startY = from.y + avatarSize(from.node) + (compact ? 8 : LABEL_BLOCK - 4);
  const endY = to.y - 6;
  const midY = (startY + endY) / 2;
  return `M ${from.x} ${startY} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${endY}`;
}

/* ------------------------------- Component ------------------------------- */

export function NetworkTree({ root, pairBonus }: { root: NetworkNode; pairBonus: number }) {
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());
  const { placed, width, height } = React.useMemo(() => layout(root, collapsed), [root, collapsed]);
  const byId = React.useMemo(() => new Map(placed.map((p) => [p.node.id, p])), [placed]);

  const [selected, setSelected] = React.useState<NetworkNode | null>(null);
  const [zoomLabel, setZoomLabel] = React.useState(100);
  // Below ~45% the name/earnings labels are unreadable; keep the canvas clean.
  const [compact, setCompact] = React.useState(false);

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const draggingRef = React.useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);

  useMotionValueEvent(scale, "change", (v) => {
    setZoomLabel(Math.round(v * 100));
    setCompact(v < 0.45);
  });

  const visible = placed;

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
      // Tall trees pin "you" near the top; short ones centre in the viewport.
      const scaledHeight = height * target;
      const topAlignY =
        scaledHeight > box.height - 32 ? (scaledHeight - box.height) / 2 + 16 : 0;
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

  // Ctrl / ⌘ + wheel (and trackpad pinch) zooms; a plain wheel keeps scrolling the page.
  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale.get() * (1 - event.deltaY * 0.002)));
      scale.set(next);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [scale]);

  /* ------------------------------ Actions ----------------------------- */

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const collapseAll = () =>
    setCollapsed(new Set(placed.filter((p) => p.node.level === 1).map((p) => p.node.id)));
  const expandAll = () => setCollapsed(new Set());

  const openNode = (node: NetworkNode) => {
    if (draggingRef.current) return;
    setSelected(node);
  };

  /* ------------------------------- Render ----------------------------- */

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <div className="flex flex-col gap-4">
          {/* Toolbar: legend + controls */}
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

          {/* Canvas */}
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
                // Let the click that ends a drag pass without opening a node.
                requestAnimationFrame(() => {
                  draggingRef.current = false;
                });
              }}
              // Centred on the viewport before transforms; x/y/scale then pan and zoom it.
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
              {/* Edges */}
              <svg
                aria-hidden
                width={width}
                height={height}
                className="pointer-events-none absolute inset-0 overflow-visible"
              >
                <AnimatePresence>
                  {visible.map((p) => {
                    if (!p.parentId) return null;
                    const parent = byId.get(p.parentId)!;
                    return (
                      <motion.path
                        key={`edge-${p.node.id}`}
                        d={edgePath(parent, p, compact)}
                        fill="none"
                        stroke={p.node.active ? "#C6F432" : "#3A3A40"}
                        strokeOpacity={p.node.active ? 0.45 : 1}
                        strokeWidth={1.5}
                        strokeDasharray={p.node.active ? undefined : "4 5"}
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        exit={{ pathLength: 0, opacity: 0, transition: { duration: 0.18 } }}
                        transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.04 * (p.node.level - 1) }}
                      />
                    );
                  })}
                </AnimatePresence>
              </svg>

              {/* Nodes */}
              <AnimatePresence>
                {visible.map((p) => (
                  <TreeNode
                    key={p.node.id}
                    placed={p}
                    compact={compact}
                    collapsed={collapsed.has(p.node.id)}
                    hiddenCount={countDescendants(p.node)}
                    selected={selected?.id === p.node.id}
                    onOpen={() => openNode(p.node)}
                    onToggle={() => toggle(p.node.id)}
                  />
                ))}
              </AnimatePresence>
            </motion.div>

            <p className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full border border-border bg-background/80 px-3 py-1 text-xs text-muted-foreground backdrop-blur sm:block">
              Only members who paid appear · Drag to pan · Ctrl + scroll to zoom · Double-click to fit
            </p>

            {/* FIX: a member with no team yet sees a single node; tell them how to grow it. */}
            {countDescendants(root) === 0 && (
              <div className="absolute inset-x-4 bottom-16 mx-auto max-w-sm rounded-xl border border-border bg-popover/90 shadow-popover backdrop-blur">
                <EmptyState
                  className="py-8"
                  icon={<UserPlus />}
                  title="Your team starts with you"
                  description="Share your invite link. Everyone who joins is placed in your tree automatically."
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

        <NodeSheet node={selected} pairBonus={pairBonus} onOpenChange={(open) => !open && setSelected(null)} />
      </TooltipProvider>
    </MotionConfig>
  );
}

/* -------------------------------- Pieces --------------------------------- */

const earningsFormatter = new Intl.NumberFormat("en-PK");

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function TreeNode({
  placed,
  compact,
  collapsed,
  hiddenCount,
  selected,
  onOpen,
  onToggle,
}: {
  placed: PlacedNode;
  compact: boolean;
  collapsed: boolean;
  hiddenCount: number;
  selected: boolean;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const { node, x, y } = placed;
  const size = avatarSize(node);
  const hasChildren = Boolean(node.left || node.right);

  return (
    <motion.div
      className="absolute flex w-[96px] flex-col items-center"
      style={{ left: x - 48, top: y }}
      initial={{ opacity: 0, scale: 0.6, y: -16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.6, y: -16, transition: { duration: 0.16 } }}
      transition={{ type: "spring", stiffness: 420, damping: 30, delay: 0.035 * node.level }}
    >
      <button
        type="button"
        onClick={onOpen}
        onPointerDownCapture={(e) => e.stopPropagation()}
        aria-label={`${node.isYou ? "You, " : ""}${node.name}, ${node.active ? "active" : "inactive"}. Open details`}
        aria-haspopup="dialog"
        className={cn("group flex cursor-pointer flex-col items-center rounded-xl", compact ? "gap-1" : "gap-4")}
      >
        <span
          className={cn(
            "relative grid place-items-center rounded-full font-semibold transition-transform duration-200 ease-out group-hover:scale-[1.06] group-active:scale-95",
            node.isYou
              ? "bg-[radial-gradient(circle_at_30%_25%,#2A3311,#141416)] text-xl text-primary ring-[3px] ring-primary shadow-glow"
              : node.active
                ? "bg-card text-sm text-foreground ring-2 ring-primary shadow-glow-sm"
                : "bg-[#141416] text-sm text-muted-foreground ring-2 ring-[#4A4A50]",
            selected && "ring-offset-2 ring-offset-background",
          )}
          style={{ width: size, height: size }}
        >
          {initials(node.name)}
          {node.isYou && (
            <span className="absolute -top-2.5 rounded-full bg-primary px-2 py-px text-xs font-bold uppercase tracking-wider text-primary-foreground">
              You
            </span>
          )}
        </span>
        {!compact && (
          <span className="flex max-w-full flex-col items-center leading-tight">
            <span className={cn("max-w-[92px] truncate text-xs font-medium", node.active ? "text-foreground" : "text-muted-foreground")}>
              {node.isYou ? "You" : node.name}
            </span>
            <span className={cn("mt-1 text-xs tabular-nums", node.active ? "text-primary" : "text-muted-foreground")}>
              {node.active ? `PKR ${earningsFormatter.format(node.earnings)}` : "Inactive"}
            </span>
          </span>
        )}
      </button>

      {hasChildren && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onToggle}
              onPointerDownCapture={(e) => e.stopPropagation()}
              aria-expanded={!collapsed}
              aria-label={collapsed ? `Expand ${node.name}'s team` : `Collapse ${node.name}'s team`}
              className={cn(
                "absolute flex h-5 min-w-5 cursor-pointer items-center justify-center gap-1 rounded-full border px-1 text-xs font-semibold transition-colors",
                "before:absolute before:-inset-1 before:content-[''] pointer-coarse:before:-inset-3", // FIX: 44px hit area on touch
                "",
                collapsed
                  ? "border-primary/50 bg-primary text-primary-foreground hover:bg-primary/90"
                  : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
              style={{ top: size - 10 }}
            >
              {collapsed ? (
                <>
                  <Plus className="size-2.5" strokeWidth={3} />
                  {hiddenCount}
                </>
              ) : (
                <Minus className="size-2.5" strokeWidth={3} />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{collapsed ? `Show ${hiddenCount} members` : "Hide team"}</TooltipContent>
        </Tooltip>
      )}
    </motion.div>
  );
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
        <Button variant="ghost" size="icon" className="size-8 rounded-md" onClick={onClick} aria-label={label}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
