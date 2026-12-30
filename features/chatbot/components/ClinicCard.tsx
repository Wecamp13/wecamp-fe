import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Phone,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatClinicServicePrice } from "@/features/clinic-services/utils/format-clinic-service-price";
import { ClinicLogo } from "@/features/clinics/components/ClinicLogo";

import type { ChatbotRecommendation } from "../types/chatbot.types";

export function ClinicCard({
  recommendation,
}: {
  recommendation: ChatbotRecommendation;
}) {
  const t = useTranslations("chatbot.clinicCard");
  const locale = useLocale();
  const { clinic, services, reasons, matched_on } = recommendation;
  const location = [clinic.address, clinic.city].filter(Boolean).join(", ");
  const clinicHref = `/clinics/${encodeURIComponent(clinic.id)}`;

  return (
    <article className="overflow-hidden rounded-2xl border border-border/80 bg-card text-card-foreground shadow-[0_10px_30px_-22px_rgba(20,10,25,0.55)]">
      <div className="flex items-start gap-3 border-b border-border/60 bg-gradient-to-br from-secondary/70 via-card to-card px-3.5 py-3.5">
        <ClinicLogo clinic={clinic} size="sm" />
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-sm leading-snug font-semibold tracking-tight [overflow-wrap:anywhere]">
            {clinic.name}
          </h3>
          {matched_on === "general_checkup" && (
            <Badge
              variant="secondary"
              className="h-5 border border-primary/10 px-2 text-[10px] font-semibold text-primary"
            >
              {t("generalCheckup")}
            </Badge>
          )}
          {location && (
            <p className="flex items-start gap-1.5 text-xs leading-snug text-muted-foreground">
              <MapPin
                aria-hidden
                className="mt-0.5 size-3.5 shrink-0 text-primary"
              />
              <span className="[overflow-wrap:anywhere]">{location}</span>
            </p>
          )}
          {clinic.phone && (
            <p className="flex items-center gap-1.5 text-xs leading-snug text-muted-foreground">
              <Phone aria-hidden className="size-3.5 shrink-0 text-primary" />
              <span>{clinic.phone}</span>
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3 px-3.5 py-3">
        {reasons.length > 0 && (
          <div className="rounded-xl bg-muted/70 px-3 py-2.5">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              <Sparkles aria-hidden className="size-3 text-primary" />
              {t("whyRecommended")}
            </p>
            <ul className="space-y-1">
              {reasons.slice(0, 2).map((reason, index) => (
                <li
                  key={`${index}-${reason}`}
                  className="flex items-start gap-1.5 text-xs leading-snug text-foreground/85"
                >
                  <CheckCircle2
                    aria-hidden
                    className="mt-0.5 size-3.5 shrink-0 text-primary"
                  />
                  <span className="[overflow-wrap:anywhere]">{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {services.length > 0 && (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 px-0.5 text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
              <Stethoscope aria-hidden className="size-3 text-primary" />
              {t("matchingServices")}
            </p>
            <ul className="space-y-1.5">
              {services.slice(0, 3).map((service) => {
                const price = Number(service.price);
                const formattedPrice = Number.isFinite(price)
                  ? formatClinicServicePrice(price, locale)
                  : service.price;
                const symptoms = service.symptoms?.trim() ?? "";

                return (
                  <li
                    key={service.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs leading-snug font-semibold [overflow-wrap:anywhere]">
                        {service.name}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
                        {t("duration", {
                          minutes: service.duration_minutes,
                        })}
                      </p>
                      {symptoms ? (
                        <p className="mt-1 text-[10px] leading-snug text-muted-foreground [overflow-wrap:anywhere]">
                          {t("symptoms", { symptoms })}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 rounded-lg bg-secondary/80 px-2 py-1 text-xs leading-none font-semibold text-primary">
                      {formattedPrice}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <Link
          href={clinicHref}
          aria-label={t("viewClinicNamed", { name: clinic.name })}
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className:
              "w-full rounded-xl border-primary/20 text-primary hover:bg-secondary hover:text-primary",
          })}
        >
          {t("viewClinic")}
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}
