"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, ShieldCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getActiveNavItem } from "@/components/dashboard/nav-items";
import { useSidebar } from "@/components/dashboard/sidebar-context";
import { ADMIN_HOME, ADMIN_NAV_ITEMS } from "@/components/admin/admin-nav";
import type { Viewer } from "@/lib/viewer";

const initials = (name: string) =>
  (name || "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

// FIX: showed the mock "Sara Ahmed · Owner" to every admin; now renders the signed-in admin.
export function AdminTopbar({ viewer }: { viewer: Viewer | null }) {
  const name = viewer?.name ?? "Admin";
  const pathname = usePathname();
  const { setMobileOpen } = useSidebar();
  const current = getActiveNavItem(pathname, ADMIN_NAV_ITEMS, ADMIN_HOME);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-(--topbar-height) shrink-0 items-center gap-2 border-b border-border px-4 sm:gap-3 sm:px-6",
        "bg-background/75 backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-background/60",
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="-ml-2 size-11 lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </Button>

      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="inline-flex shrink-0 items-center gap-2 rounded-md border border-primary/25 bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
          <ShieldCheck aria-hidden className="size-3.5" />
          Admin Panel
        </span>
        <span aria-hidden className="hidden text-border sm:inline">
          /
        </span>
        <span className="hidden truncate font-medium text-foreground sm:inline">{current?.label ?? "Overview"}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="hidden h-9 md:inline-flex">
          <Link href="/dashboard">
            <LayoutDashboard />
            User dashboard
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open admin account menu"
              className="group flex h-11 cursor-pointer items-center gap-2 rounded-full p-1 pointer-coarse:min-w-11 transition-colors duration-150 hover:bg-accent lg:h-10 sm:pr-3"
            >
              <Avatar className="size-8 ring-1 ring-primary/40">
                <AvatarFallback className="bg-primary text-primary-foreground">{initials(name)}</AvatarFallback>
              </Avatar>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-xs font-medium text-foreground">{name}</span>
                <span className="block text-xs text-muted-foreground">Admin</span>
              </span>
              <ChevronDown
                aria-hidden
                className="hidden size-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 sm:block"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="flex flex-col">
              <span className="text-sm font-semibold">{name}</span>
              <span className="text-xs font-normal text-muted-foreground">{viewer?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard">
                <LayoutDashboard />
                User dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {/* FIX: "Log out" only linked to /login and never ended the session. */}
            <DropdownMenuItem variant="destructive" onSelect={() => void signOut({ callbackUrl: "/login" })}>
              <LogOut className="text-danger" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
