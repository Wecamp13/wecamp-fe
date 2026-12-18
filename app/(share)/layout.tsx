import type { ReactNode } from "react";
import { Be_Vietnam_Pro } from "next/font/google";

import { PublicHeader } from "@/components/layout/PublicHeader";
import Footer from "@/components/layout/Footer";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${beVietnamPro.variable} customer-shell flex min-h-svh flex-col bg-background text-foreground`}
    >
      <PublicHeader />

      <main>{children}</main>

      <Footer />
    </div>
  );
}
