import { BadgeCheck, Banknote, BookOpen, CreditCard, LayoutDashboard, Settings, ShieldCheck, UserCog, Users } from "lucide-react";

import type { NavGroupConfig, NavItem } from "@/components/dashboard/nav-items";

export const ADMIN_HOME = "/admin";

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Courses", href: "/admin/courses", icon: BookOpen },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "KYC review", href: "/admin/kyc", icon: BadgeCheck },
  { label: "Withdrawals", href: "/admin/withdrawals", icon: Banknote },
  { label: "Settings", href: "/admin/settings", icon: Settings },
  { label: "Admins", href: "/admin/admins", icon: ShieldCheck },
  { label: "Agents", href: "/admin/agents", icon: UserCog },
];

export const ADMIN_NAV_GROUPS: NavGroupConfig[] = [
  { label: "Operations", items: ADMIN_NAV_ITEMS.slice(0, 7) },
  { label: "Team", items: ADMIN_NAV_ITEMS.slice(7) },
];
