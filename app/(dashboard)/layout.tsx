import { Sidebar } from "@/components/dashboard/Sidebar";
import { SidebarProvider } from "@/components/dashboard/sidebar-context";
import { Topbar } from "@/components/dashboard/Topbar";
import { redirect } from "next/navigation";

import { getViewer } from "@/lib/viewer";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // FIX: real signed-in user for the topbar (was mock data).
  const viewer = await getViewer();
  // Suspension takes effect on the next request, even with a live JWT.
  if (viewer?.isSuspended) redirect("/login?error=suspended");
  // Membership is the gate: until the fee is paid (or an admin activates the
  // account), the dashboard, courses and affiliate tools stay closed.
  if (viewer && !viewer.isActive && !viewer.isAdmin) redirect("/deposit");
  return (
    <SidebarProvider>
      <div className="flex min-h-dvh w-full">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar viewer={viewer} />
          <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
