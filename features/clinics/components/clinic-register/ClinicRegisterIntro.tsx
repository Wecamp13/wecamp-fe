"use client";

import { useTranslations } from "next-intl";
import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";

const STEPS = ["account", "details", "submit"] as const;

export default function ClinicRegisterIntro() {
  const t = useTranslations("clinicRegister");

  return (
    <section className="flex min-w-0 flex-col gap-8">
      <div className="space-y-4">
        <Badge
          variant="secondary"
          className="h-6 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#853653] dark:bg-primary/20 dark:text-primary-foreground"
        >
          {t("badge")}
        </Badge>

        <h1 className="text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          {t("title")}
        </h1>

        <p className="text-base leading-7 text-muted-foreground">
          {t("description")}
        </p>
      </div>

      <ol className="space-y-5">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-4">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F7E6EB] text-sm font-semibold text-[#853653] dark:bg-primary/20 dark:text-primary-foreground"
              aria-hidden="true"
            >
              {index + 1}
            </span>

            <div className="min-w-0 space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                {t(`steps.${step}.title`)}
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {t(`steps.${step}.description`)}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
        <ShieldCheck
          className="mt-0.5 size-5 shrink-0 text-[#853653] dark:text-primary-foreground"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-foreground">
            {t("notice.title")}
          </p>
          <p className="text-sm leading-6 text-muted-foreground">
            {t("notice.description")}
          </p>
        </div>
      </div>
    </section>
  );
}
