"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import {
  Bell,
  BellOff,
  ChevronDown,
  Copy,
  CreditCard,
  LogOut,
  Menu,
  UserRound,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getActiveNavItem } from "@/components/dashboard/nav-items";
import { useSidebar } from "@/components/dashboard/sidebar-context";

import type { Viewer } from "@/lib/viewer";

const CURRENCY = "PKR";

const balanceFormatter = new Intl.NumberFormat("en-PK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function initials(name: string) {
  return (name || "?")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// FIX: the topbar showed a mock member ("Ayesha Khan", PKR 1,500) to every signed-in user.
// It now renders the real viewer passed down from the dashboard layout.
export function Topbar({ viewer }: { viewer: Viewer | null }) {
  const pathname = usePathname();
  const { setMobileOpen } = useSidebar();
  const current = getActiveNavItem(pathname);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-(--topbar-height) shrink-0 items-center gap-2 border-b border-border px-4 sm:gap-3 sm:px-6",
        "bg-background/75 backdrop-blur-xl backdrop-saturate-150 supports-[backdrop-filter]:bg-background/60",
      )}
    >
      {/* Mobile menu toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="-ml-2 size-11 lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </Button>

      {/* Location */}
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="hidden text-muted-foreground sm:inline">Dashboard</span>
        <span aria-hidden className="hidden text-border sm:inline">
          /
        </span>
        <span className="truncate font-medium text-foreground">{current?.label ?? "Dashboard"}</span>
      </div>

      <div className="ml-auto flex items-center gap-2 sm:gap-2">
        <WalletChip balance={viewer?.walletBalance ?? 0} />
        <NotificationsMenu />
        <UserMenu viewer={viewer} />
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */

function WalletChip({ balance }: { balance: number }) {
  return (
    <Link
      href="/dashboard/wallet"
      aria-label={`Wallet balance ${CURRENCY} ${balanceFormatter.format(balance)}`}
      className={cn(
        "group flex h-9 items-center gap-2 rounded-full border border-border bg-card pl-1 pr-3 text-sm pointer-coarse:h-11", // FIX: 44px on touch
        "transition-[border-color,background-color,transform] duration-150 hover:border-primary/40 hover:bg-accent active:scale-[0.97]",
        "",
      )}
    >
      <span className="grid size-7 place-items-center rounded-full bg-primary/12 text-primary">
        <Wallet aria-hidden className="size-3.5" strokeWidth={2.25} />
      </span>
      <span className="flex items-baseline gap-1 font-semibold tabular-nums tracking-tight text-foreground">
        <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
          {CURRENCY}
        </span>
        {balanceFormatter.format(balance)}
      </span>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */

// FIX: this menu listed three invented notifications ("Deposit verified", "New L1 referral"…) to real
// users. There's no notification feed yet, so it shows an honest empty state with no unread dot.
function NotificationsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-11 rounded-full lg:size-10" aria-label="Notifications">
          <Bell className="size-5" strokeWidth={1.75} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="px-4 py-3">
          <DropdownMenuLabel className="p-0 text-sm font-semibold">Notifications</DropdownMenuLabel>
        </div>
        <DropdownMenuSeparator className="mx-0 my-0" />
        <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
          <span className="grid size-10 place-items-center rounded-full border border-border bg-card text-muted-foreground">
            <BellOff aria-hidden className="size-4" />
          </span>
          <p className="text-sm font-medium text-foreground">You&rsquo;re all caught up</p>
          <p className="text-xs text-muted-foreground">Deposits, referrals and payouts will show up here.</p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------- */

function UserMenu({ viewer }: { viewer: Viewer | null }) {
  const name = viewer?.name ?? "Your account";
  const copyReferral = async () => {
    // FIX: /join doesn't exist; invite links go to /register?ref=, which pre-fills the code.
    const link = `${window.location.origin}/register?ref=${viewer?.referralCode ?? ""}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Referral link copied", { description: link });
    } catch {
      toast.error("Couldn't copy the link", { description: link });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className={cn(
            "group flex h-11 cursor-pointer items-center gap-2 rounded-full p-1 transition-colors duration-150 lg:h-10 pointer-coarse:min-w-11",
            "hover:bg-accent",
          )}
        >
          <Avatar className="size-8 ring-1 ring-border">
            <AvatarFallback className="bg-primary/15 text-primary">{initials(name)}</AvatarFallback>
          </Avatar>
          <ChevronDown
            aria-hidden
            className="mr-1 hidden size-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 sm:block"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 py-3">
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary/15 text-primary">{initials(name)}</AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{name}</span>
            <span className="truncate text-xs font-normal text-muted-foreground">{viewer?.email}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/dashboard/settings">
              <UserRound />
              Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/dashboard/wallet">
              <CreditCard />
              Wallet
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={copyReferral}>
            <Copy />
            Copy referral link
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {/* FIX: "Log out" only linked to /login and never ended the session. */}
        <DropdownMenuItem variant="destructive" onSelect={() => void signOut({ callbackUrl: "/login" })}>
          <LogOut className="text-danger" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
