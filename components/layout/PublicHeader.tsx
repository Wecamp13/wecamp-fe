"use client";

import Link from "next/link";
import { Bell, Moon, PawPrint, Sun } from "lucide-react";
import { CircleFlag } from "react-circle-flags";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { useLangStore } from "@/stores/use-lang-store";

export function PublicHeader() {
  const router = useRouter();
  const t = useTranslations("index");

  const [isSwitchingLocale, startLocaleSwitch] = useTransition();

  const { resolvedTheme, setTheme } = useTheme();

  const language = useLangStore((state) => state.language);
  const changeLang = useLangStore((state) => state.changeLang);

  const nextLocale = language === "vi" ? "en" : "vi";

  const nextLocaleLabel =
    nextLocale === "vi" ? t("language_vietnamese") : t("language_english");

  function handleToggleLang() {
    if (isSwitchingLocale) return;

    changeLang(nextLocale);

    startLocaleSwitch(() => {
      router.refresh();
    });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background shadow-sm">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4">
        {/* logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-1.5 text-xl font-bold tracking-tight sm:text-2xl"
          aria-label="PetCare - Home"
        >
          <PawPrint
            aria-hidden="true"
            className="size-5 text-primary sm:size-6"
          />
          <span className="text-[#291f2b] dark:text-[#f7f0f3]">Pet</span>
          <span className="-ml-1.5 text-[#853653] dark:text-[#c47794]">
            Care
          </span>
        </Link>

        {/* actions */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* notifications */}
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="size-10 text-muted-foreground hover:text-foreground"
            aria-label={t("notifications")}
            title={t("notifications")}
          >
            <Bell className="size-4" aria-hidden="true" />
          </Button>

          {/* theme */}
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="relative size-10 text-muted-foreground hover:text-foreground"
            aria-label={t("toggle_theme")}
            title={t("toggle_theme")}
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />

          {/* lang toggle */}
          <Button
            type="button"
            variant="ghost"
            disabled={isSwitchingLocale}
            className="h-10 gap-2 px-2.5 text-muted-foreground hover:text-foreground"
            aria-label={t("switch_language_to", {
              language: nextLocaleLabel,
            })}
            title={t("switch_language_to", {
              language: nextLocaleLabel,
            })}
            onClick={handleToggleLang}
          >
            <CircleFlag
              countryCode={language === "vi" ? "vn" : "gb"}
              className="size-4 shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold uppercase tracking-wide">
              {language}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
}
