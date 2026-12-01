"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { ADMIN_HOME, ADMIN_NAV_GROUPS } from "@/components/admin/admin-nav";

/** Client wrapper: nav items carry icon components, which can't be passed from a server layout. */
export function AdminSidebar() {
  return <Sidebar groups={ADMIN_NAV_GROUPS} homeHref={ADMIN_HOME} badge="Admin" />;
}
