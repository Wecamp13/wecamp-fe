import type { ReactNode } from "react";
import { Be_Vietnam_Pro } from "next/font/google";
import { CustomerHeader } from "@/components/layout/CustomerHeader";

const heading = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${heading.variable} customer-shell min-h-svh bg-background text-foreground`}>
      <CustomerHeader />
      <main className="mx-auto max-w-[1104px] px-5 py-8 sm:px-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
