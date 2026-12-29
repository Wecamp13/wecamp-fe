import type { ReactNode } from "react";

import { PublicFooter } from "@/components/layout/public/PublicFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />

      {/* Main Content */}
      <main className="flex min-h-0 flex-1 flex-col p-4 md:p-6">
        {children}
      </main>

      {/* Footer */}
      <PublicFooter />
    </div>
  );
}
