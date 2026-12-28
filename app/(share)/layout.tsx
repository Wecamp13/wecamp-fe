import type { ReactNode } from "react";
import { Be_Vietnam_Pro } from "next/font/google";
import { ServerAuthGate } from "@/components/auth/server-auth-gate";
import { ClientAuthGuard } from "@/components/auth/client-auth-guard";

import { PublicHeader } from "@/components/layout/PublicHeader";
import PublicFooter from "@/components/layout/public/PublicFooter";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export default function ShareLayout({ children }: { children: ReactNode }) {
  return (
    <ServerAuthGate
      shell={(content) => (
        <div
          className={`${beVietnamPro.variable} customer-shell flex min-h-svh flex-col bg-background text-foreground`}
        >
          <PublicHeader showGuestActions={false} />

          <ClientAuthGuard requiredRoles={undefined}>
            <main>{content}</main>
          </ClientAuthGuard>

          <PublicFooter />
        </div>
      )}
    >
      {children}
    </ServerAuthGate>
  );
}
