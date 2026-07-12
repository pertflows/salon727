import type { Metadata } from "next";

import { DemoRoleProvider } from "@/hooks/use-demo-role";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DemoRoleProvider>
      <div className="min-h-dvh">
        <DashboardSidebar />
        <div className="flex min-h-dvh flex-col lg:pl-60">
          <DashboardTopbar />
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </DemoRoleProvider>
  );
}
