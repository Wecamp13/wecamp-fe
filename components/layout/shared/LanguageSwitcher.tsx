"use client";

import { useTransition } from "react";
import { CircleFlag } from "react-circle-flags";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLangStore } from "@/stores/use-lang-store";

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const router = useRouter();
  const t = useTranslations("common");
  const [isSwitchingLocale, startLocaleSwitch] = useTransition();

  const language = useLangStore((state) => state.language);
  const changeLang = useLangStore((state) => state.changeLang);

  const nextLocale = language === "vi" ? "en" : "vi";
  const nextLocaleLabel =
    nextLocale === "vi"
      ? t("language.vietnamese")
      : t("language.english");

  function handleToggleLang() {
    if (isSwitchingLocale) return;
    changeLang(nextLocale);
    startLocaleSwitch(() => {
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      disabled={isSwitchingLocale}
      className={cn(
        "h-10 gap-2 px-2.5 text-muted-foreground hover:text-foreground",
        compact && "size-9 px-0 sm:h-10 sm:w-auto sm:px-2.5",
      )}
      aria-label={t("language.switch_to", { language: nextLocaleLabel })}
      title={t("language.switch_to", { language: nextLocaleLabel })}
      onClick={handleToggleLang}
    >
      <CircleFlag
        countryCode={language === "vi" ? "vn" : "gb"}
        className="size-4 shrink-0"
        aria-hidden="true"
      />
      <span
        className={cn(
          "text-xs font-semibold uppercase tracking-wide",
          compact && "hidden sm:inline",
        )}
      >
        {language}
      </span>
    </Button>
  );
}
