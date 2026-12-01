import type { Metadata } from "next";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { SidebarProvider } from "@/components/dashboard/sidebar-context";
import { redirect } from "next/navigation";

import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Venaxa Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // FIX: real signed-in admin for the topbar (was mock data).
  const viewer = await getViewer();
  // Suspension takes effect on the next request, even with a live JWT.
  if (viewer?.isSuspended) redirect("/login?error=suspended");
  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar viewer={viewer} />
          <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
