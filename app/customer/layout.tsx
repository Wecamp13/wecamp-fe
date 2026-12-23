import type { ReactNode } from "react";
import { Be_Vietnam_Pro } from "next/font/google";
import { ServerAuthGate } from "@/components/auth/server-auth-gate";
import { ClientAuthGuard } from "@/components/auth/client-auth-guard";
import type { UserRole } from "@/features/profile/types/profile-user.types";

import { CustomerHeader } from "@/components/layout/CustomerHeader";

const heading = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const REQUIRED_ROLES: readonly UserRole[] = ["CUSTOMER"];

export default function CustomerLayout({
  children,
}: { children: ReactNode }) {
  return (
    <ServerAuthGate requiredRoles={REQUIRED_ROLES}>
      <div className={`${heading.variable} customer-shell min-h-svh bg-background text-foreground`}>
        <CustomerHeader />

        <ClientAuthGuard requiredRoles={REQUIRED_ROLES}>
          <main className="mx-auto max-w-[1104px] px-5 py-8 sm:px-8 sm:py-12">
            {children}
          </main>
        </ClientAuthGuard>
      </div>
    </ServerAuthGate>
  );
}
