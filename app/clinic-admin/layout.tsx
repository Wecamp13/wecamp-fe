import type { ReactNode } from "react";
import { ServerAuthGate } from "@/components/auth/server-auth-gate";
import { ClientAuthGuard } from "@/components/auth/client-auth-guard";
import type { UserRole } from "@/features/profile/types/profile-user.types";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import Footer from "@/components/layout/Footer";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { DashboardHeader } from "@/components/layout/Header";

type DashboardLayoutProps = {
  children: ReactNode;
};

const REQUIRED_ROLES: readonly UserRole[] = ["CLINIC_ADMIN"];

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <ServerAuthGate requiredRoles={REQUIRED_ROLES}>
      <SidebarProvider defaultOpen>
        <AppSidebar />

        <SidebarInset className="min-h-svh min-w-0">
          <DashboardHeader />

          <ClientAuthGuard requiredRoles={REQUIRED_ROLES}>
            <main className="flex min-h-0 flex-1 flex-col p-4 md:p-6">
              {children}
            </main>
          </ClientAuthGuard>

          <Footer />
        </SidebarInset>
      </SidebarProvider>
    </ServerAuthGate>
  );
}
