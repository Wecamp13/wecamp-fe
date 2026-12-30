import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getLocale } from "next-intl/server";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Suspense } from "react";
import QueryProvider from "@/components/providers/query-provider";
import RequestLocaleProvider from "@/components/providers/request-locale-provider";
import AuthProvider from "@/components/providers/auth-provider";
import { Toaster } from "@/components/ui/toast";
import { ChatWidget } from "@/features/chatbot/components/ChatWidget";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PetCare",
  description: "Care for every paw",
};

export const instant = false;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Suspense fallback={null}>
            <RequestLocaleProvider>
              <QueryProvider>
                <AuthProvider>
                  {children}
                  <ChatWidget />
                  <Toaster />
                </AuthProvider>
              </QueryProvider>
            </RequestLocaleProvider>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
