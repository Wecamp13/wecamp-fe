"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { PawPrint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLangStore } from "@/stores/use-lang-store";

export function CustomerHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const changeLang = useLangStore((state) => state.changeLang);
  const [pending, startTransition] = useTransition();
  const t = useTranslations("index");
  const pets = useTranslations("pets");
  const booking = useTranslations("visits");

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex min-h-18 max-w-[1104px] flex-wrap items-center gap-2 px-5 py-2 sm:gap-10 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-1.5 rounded-lg text-lg font-bold text-primary">
          <PawPrint aria-hidden className="size-5" />
          PetCare
        </Link>
        <nav className="flex flex-wrap">
          <Link
            href="/customer/pets"
            aria-current={(pathname === "/customer/pets" || pathname.startsWith("/customer/pets/")) ? "page" : undefined}
            className="flex min-h-11 items-center rounded-xl px-2 text-sm font-medium hover:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:text-primary sm:px-4"
          >
            {pets("nav")}
          </Link>
          <Link href="/customer/appointments"
            aria-current={pathname.startsWith("/customer/appointments") ? "page" : undefined}
            className="flex min-h-11 items-center rounded-xl px-2 text-sm font-medium hover:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:text-primary sm:px-4">
            {booking("mine")}
          </Link>
        </nav>
        <div className="ml-auto flex rounded-xl border bg-background p-0.5">
          {(["vi", "en"] as const).map((lang) => (
            <Button
              key={lang}
              type="button"
              variant="ghost"
              aria-label={t(lang === "vi" ? "language_vietnamese" : "language_english")}
              aria-pressed={locale === lang}
              disabled={pending}
              className="size-11 rounded-[10px] text-sm text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary"
              onClick={() => {
                if (lang === locale) return;
                changeLang(lang);
                startTransition(() => router.refresh());
              }}
            >
              {lang.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>
    </header>
  );
}
