"use client";

import { CalendarHeart } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { usePublicClinicService } from "@/features/clinics/hooks/use-public-clinic-service";

import { parseVisitRequestPath } from "../utils/visit-request-path";

/** Tells someone who left a visit request which one they will return to. */
export function VisitRequestNotice() {
  const t = useTranslations("booking");
  const request = parseVisitRequestPath(useSearchParams().get("next"));
  const service = usePublicClinicService(
    request?.clinicId ?? "",
    request?.serviceId ?? "",
  );

  if (!request) return null;

  return (
    <p className="flex items-start gap-2 rounded-lg bg-secondary px-3 py-2.5 text-sm leading-[21px] text-secondary-foreground [overflow-wrap:anywhere]">
      <CalendarHeart aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
      {service.data
        ? t("continueFor", { service: service.data.name })
        : t("continueRequest")}
    </p>
  );
}
