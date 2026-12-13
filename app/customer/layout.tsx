import type { ReactNode } from "react";
import { DashboardHeader } from "@/components/layout/Header";

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground not-dark:[--background:#FBF8F5] not-dark:[--foreground:#291F2B] not-dark:[--card:#FFFFFF] not-dark:[--card-foreground:#291F2B] not-dark:[--muted-foreground:#665B66] not-dark:[--primary:#853653] not-dark:[--ring:#623E98]">
      <DashboardHeader title="PetCare" showSidebar={false} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
