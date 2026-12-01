import {
  BookOpen,
  CheckSquare,
  LayoutDashboard,
  Network,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Network", href: "/dashboard/network", icon: Network },
  { label: "Wallet", href: "/dashboard/wallet", icon: Wallet },
  { label: "Tasks", href: "/dashboard/tasks", icon: CheckSquare },
  { label: "Courses", href: "/dashboard/courses", icon: BookOpen },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

export type NavGroupConfig = {
  label: string;
  items: NavItem[];
  /** Push this group to the bottom of the rail. */
  pinBottom?: boolean;
};

export const USER_NAV_GROUPS: NavGroupConfig[] = [
  { label: "Menu", items: NAV_ITEMS.filter((i) => i.href !== "/dashboard/settings") },
  { label: "Account", items: NAV_ITEMS.filter((i) => i.href === "/dashboard/settings"), pinBottom: true },
];

/** The home item matches only its exact path; every other item matches its subtree. */
export function isNavItemActive(pathname: string, href: string, homeHref = "/dashboard") {
  if (href === homeHref) return pathname === homeHref;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getActiveNavItem(pathname: string, items: NavItem[] = NAV_ITEMS, homeHref = "/dashboard") {
  return items.find((item) => isNavItemActive(pathname, item.href, homeHref));
}
