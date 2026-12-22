import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";

import type { Clinic } from "../types/clinic.types";
import { ClinicLogo } from "./ClinicLogo";

function locationText(clinic: Clinic) {
  return [clinic.address, clinic.city].filter(Boolean).join(", ");
}

export function ClinicListItem({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics");
  const location = locationText(clinic);

  return (
    <li className="grid grid-cols-[auto_1fr] items-start gap-4 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5 sm:p-6">
      <ClinicLogo clinic={clinic} />
      <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
        <h2 className="text-lg leading-[26px] font-semibold">{clinic.name}</h2>
        {clinic.description && (
          <p className="line-clamp-2 text-sm leading-[21px] text-muted-foreground">
            {clinic.description}
          </p>
        )}
        {location && (
          <p className="flex items-start gap-2 text-sm leading-[21px] text-muted-foreground">
            <MapPin
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
            <span>{location}</span>
          </p>
        )}
        {clinic.phone && (
          <p className="flex items-center gap-2 text-sm leading-[21px] text-muted-foreground">
            <Phone aria-hidden className="size-4 shrink-0 text-primary" />
            <span>{clinic.phone}</span>
          </p>
        )}
      </div>
      <Link
        href={`/clinics/${encodeURIComponent(clinic.id)}`}
        aria-label={t("viewNamed", { name: clinic.name })}
        className={buttonVariants({
          className:
            "col-span-2 min-h-11 rounded-xl px-5 hover:bg-(--pet-hover) sm:col-span-1",
        })}
      >
        {t("view")}
      </Link>
    </li>
  );
}
