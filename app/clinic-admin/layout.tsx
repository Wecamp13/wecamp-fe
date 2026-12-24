import type { ReactNode } from "react";
import { ServerAuthGate } from "@/components/auth/server-auth-gate";
import { ClientAuthGuard } from "@/components/auth/client-auth-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import Footer from "@/components/layout/Footer";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { DashboardHeader } from "@/components/layout/Header";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <ServerAuthGate
      requiredRoles={CLINIC_ADMIN_ROLES}
      shell={(content) => (
        <SidebarProvider defaultOpen>
          <AppSidebar />

          <SidebarInset className="min-h-svh min-w-0">
            <DashboardHeader />

            <ClientAuthGuard requiredRoles={CLINIC_ADMIN_ROLES}>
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
