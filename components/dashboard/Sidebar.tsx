"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  USER_NAV_GROUPS,
  isNavItemActive,
  type NavGroupConfig,
  type NavItem,
} from "@/components/dashboard/nav-items";
import { useSidebar } from "@/components/dashboard/sidebar-context";

const EXPANDED_WIDTH = 256;
// FIX: 68 = 12px inset + 44px item + 12px inset, so collapsed icons sit centred on the 4px grid.
const COLLAPSED_WIDTH = 68;

const RAIL_TRANSITION: Transition = { duration: 0.28, ease: [0.32, 0.72, 0, 1] };
const LABEL_TRANSITION: Transition = { duration: 0.16, ease: "easeOut" };

/* -------------------------------------------------------------------------- */
/*                                   Sidebar                                  */
/* -------------------------------------------------------------------------- */

type SidebarProps = {
  groups?: NavGroupConfig[];
  homeHref?: string;
  /** Small chip next to the wordmark, e.g. "Admin". */
  badge?: string;
};

export function Sidebar({ groups = USER_NAV_GROUPS, homeHref = "/dashboard", badge }: SidebarProps) {
  const { ready, collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const pathname = usePathname();

  // Close the mobile drawer whenever the route changes.
  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname, setMobileOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={150}>
        {/* Desktop rail */}
        <motion.aside
          aria-label="Sidebar"
          initial={false}
          animate={{ width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
          transition={ready ? RAIL_TRANSITION : { duration: 0 }}
          className="sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar lg:flex"
        >
          <SidebarBody
            groups={groups}
            homeHref={homeHref}
            badge={badge}
            collapsed={collapsed}
            pathname={pathname}
            layoutGroup="desktop"
            footer={
              <CollapseToggle collapsed={collapsed} onToggle={toggleCollapsed} />
            }
          />
        </motion.aside>

        {/* Mobile drawer */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            className="w-[280px] max-w-[85vw] border-sidebar-border bg-sidebar lg:hidden"
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SheetDescription className="sr-only">Venaxa {badge ? `${badge.toLowerCase()} ` : ""}sections</SheetDescription>
            <SidebarBody
              groups={groups}
              homeHref={homeHref}
              badge={badge}
              collapsed={false}
              pathname={pathname}
              layoutGroup="mobile"
            />
          </SheetContent>
        </Sheet>
      </TooltipProvider>
    </MotionConfig>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Body                                    */
/* -------------------------------------------------------------------------- */

function SidebarBody({
  groups,
  homeHref,
  badge,
  collapsed,
  pathname,
  layoutGroup,
  footer,
}: {
  groups: NavGroupConfig[];
  homeHref: string;
  badge?: string;
  collapsed: boolean;
  pathname: string;
  layoutGroup: string;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex h-full w-full min-w-0 flex-col">
      <Logo collapsed={collapsed} homeHref={homeHref} badge={badge} />

      <nav aria-label="Main" className="flex flex-1 flex-col gap-6 overflow-y-auto overflow-x-hidden px-3 py-5">
        {groups.map((group) => (
          <NavGroup
            key={group.label}
            label={group.label}
            collapsed={collapsed}
            className={group.pinBottom ? "mt-auto" : undefined}
          >
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={isNavItemActive(pathname, item.href, homeHref)}
                collapsed={collapsed}
                layoutGroup={layoutGroup}
              />
            ))}
          </NavGroup>
        ))}
      </nav>

      {footer ? <div className="border-t border-sidebar-border px-3 py-3">{footer}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Logo                                    */
/* -------------------------------------------------------------------------- */

function Logo({ collapsed, homeHref, badge }: { collapsed: boolean; homeHref: string; badge?: string }) {
  return (
    <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-3">
      <Link
        href={homeHref}
        aria-label={`Venaxa${badge ? ` ${badge}` : ""} — go to overview`}
        className="flex items-center gap-1 rounded-md"
      >
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center"
        >
          {/* FIX: mark centred in a 44px slot that lines up with the nav icons below; decorative glow removed. */}
          <span className="grid size-8 place-items-center rounded-md bg-primary text-base font-black leading-none text-primary-foreground">
            V
          </span>
        </span>
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.span
              key="wordmark"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={LABEL_TRANSITION}
              className="flex items-center gap-2 whitespace-nowrap text-base font-semibold tracking-[0.22em] text-foreground"
            >
              VENAXA
              {badge && (
                <span className="rounded border border-primary/30 bg-primary/10 px-2 py-1 text-xs font-semibold tracking-wider text-primary">
                  {badge.toUpperCase()}
                </span>
              )}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Nav pieces                                 */
/* -------------------------------------------------------------------------- */

function NavGroup({
  label,
  collapsed,
  className,
  children,
}: {
  label: string;
  collapsed: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="relative h-5 px-3">
        <AnimatePresence initial={false}>
          {collapsed ? (
            <motion.span
              key="rule"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={LABEL_TRANSITION}
              className="absolute inset-x-4 top-1/2 h-px bg-sidebar-border"
            />
          ) : (
            <motion.span
              key="label"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={LABEL_TRANSITION}
              className="absolute inset-x-3 top-0 whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <ul className="flex flex-col gap-1">{children}</ul>
    </div>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  layoutGroup,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  layoutGroup: string;
}) {
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
        "",
        active
          ? "bg-accent text-foreground"
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId={`${layoutGroup}-active-indicator`}
          aria-hidden
          transition={{ type: "spring", stiffness: 520, damping: 40 }}
          className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-primary"
        />
      )}
      <Icon
        aria-hidden
        strokeWidth={active ? 2.25 : 1.75}
        className={cn(
          "size-5 shrink-0 transition-colors duration-150",
          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
        )}
      />
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.span
            key="label"
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={LABEL_TRANSITION}
            className="truncate whitespace-nowrap"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );

  return (
    <li>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      ) : (
        link
      )}
    </li>
  );
}

function CollapseToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  const button = (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={!collapsed}
      className="group flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent/60 hover:text-foreground"
    >
      <Icon aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.span
            key="label"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={LABEL_TRANSITION}
            className="flex flex-1 items-center justify-between whitespace-nowrap"
          >
            Collapse
            <kbd className="rounded border border-border bg-background px-2 py-1 font-sans text-xs font-medium tracking-wider text-muted-foreground">
              Ctrl B
            </kbd>
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );

  return collapsed ? (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">Expand sidebar · Ctrl B</TooltipContent>
    </Tooltip>
  ) : (
    button
  );
}
