import type { ReactNode } from "react";
import { Be_Vietnam_Pro } from "next/font/google";

import { ServerAuthGate } from "@/components/auth/server-auth-gate";
import { ClientAuthGuard } from "@/components/auth/client-auth-guard";
import { PublicHeader } from "@/components/layout/PublicHeader";
import PublicFooter from "@/components/layout/public/PublicFooter";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";

const heading = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <ServerAuthGate
      requiredRoles={CUSTOMER_ROLES}
      shell={(content) => (
        <div
          className={`${heading.variable} customer-shell flex min-h-svh flex-col bg-background text-foreground`}
        >
          <PublicHeader variant="customer" showGuestActions={false} />

          <ClientAuthGuard requiredRoles={CUSTOMER_ROLES}>
            <main className="mx-auto w-full max-w-[1104px] flex-1 px-5 py-8 sm:px-8 sm:py-12">
              {content}
            </main>
          </ClientAuthGuard>

          <PublicFooter />
        </div>
      )}
    >
      {children}
    </ServerAuthGate>
  );
}
