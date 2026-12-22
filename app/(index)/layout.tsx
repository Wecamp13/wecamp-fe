import type { ReactNode } from "react";

import Footer from "@/components/layout/Footer";
import { DashboardHeader } from "@/components/layout/Header";
import { PublicHeader } from "@/components/layout/PublicHeader";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <>
      <PublicHeader />

      {/* Main Content */}
      <main className="flex min-h-0 flex-1 flex-col p-4 md:p-6">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </>
  );
}
