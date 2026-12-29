"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/stores/use-auth-store";

interface SendPageLayoutProps {
  title: string;
  description: string;
  backHref: string;
  // Give the result a key made of the user's id: Next.js keeps a page it
  // leaves, and the key drops the draft of the previous account when another
  // one signs in.
  children: (userId: string) => ReactNode;
}

export function SendPageLayout({
  title,
  description,
  backHref,
  children,
}: SendPageLayoutProps) {
  const t = useTranslations("notifications.send");
  const userId = useAuthStore((state) => state.user?.id);

  return (
    <div className="w-full min-w-0 max-w-3xl space-y-5 p-3">
      <header>
        <Link
          href={backHref}
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("back")}
        </Link>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </header>
      {/* Without the wait, the key would also drop what was typed before the
          account was known. */}
      {userId ? (
        children(userId)
      ) : (
        <Skeleton className="h-96 w-full rounded-lg" />
      )}
    </div>
  );
}
