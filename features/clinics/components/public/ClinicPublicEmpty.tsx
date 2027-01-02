"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

interface ClinicPublicEmptyProps {
  onClear: () => void;
}

export function ClinicPublicEmpty({ onClear }: ClinicPublicEmptyProps) {
  const t = useTranslations("clinics.public");

  return (
    <div
      role="status"
      className="rounded-lg border border-dashed bg-card p-12 text-center"
    >
      <h2 className="text-lg font-semibold text-balance">
        {t("empty.title")}
      </h2>
      <p className="mt-2 text-sm leading-[21px] text-muted-foreground">
        {t("empty.hint")}
      </p>
      <Button
        variant="outline"
        className="mt-6 min-h-10 rounded-lg"
        onClick={onClear}
      >
        {t("empty.clear")}
      </Button>
    </div>
  );
}
