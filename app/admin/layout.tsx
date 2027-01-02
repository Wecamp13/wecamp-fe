import type { ReactNode } from "react";
import { ServerAuthGate } from "@/components/auth/server-auth-gate";
import { ClientAuthGuard } from "@/components/auth/client-auth-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import Footer from "@/components/layout/Footer";
import { AdminSidebar } from "@/components/layout/admin/AdminSidebar";
import { PortalHeader } from "@/components/layout/shared/PortalHeader";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <ServerAuthGate
      requiredRoles={ADMIN_ROLES}
      shell={(content) => (
        <SidebarProvider defaultOpen>
          <AdminSidebar />

          <SidebarInset className="min-h-svh min-w-0">
            <PortalHeader portal="admin" title="Dashboard" />

            <ClientAuthGuard requiredRoles={ADMIN_ROLES}>
              <main className="flex min-h-0 flex-1 flex-col p-4 md:p-6">
                {content}
              </main>
            </ClientAuthGuard>

            <Footer />
          </SidebarInset>
        </SidebarProvider>
      )}
    >
      {children}
    </ServerAuthGate>
  );
}
