"use client";

import { useState } from "react";
import Image from "next/image";
import { Stethoscope } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import type { Clinic } from "../../types/clinic.types";

/** Clinic photo with a fallback. Set the size with `className`. */
export function ClinicImage({
  clinic,
  sizes,
  className,
}: {
  clinic: Pick<Clinic, "name" | "logo_url">;
  sizes: string;
  className?: string;
}) {
  const t = useTranslations("clinics.details");
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border-4 border-card bg-secondary shadow-sm",
        className,
      )}
    >
      {clinic.logo_url && !failed ? (
        <Image
          src={clinic.logo_url}
          alt={t("imageAlt", { name: clinic.name })}
          fill
          loading="eager"
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(true)}
          unoptimized
        />
      ) : (
        <div className="flex h-full items-center justify-center">
          <Stethoscope
            aria-hidden
            className="size-12 text-secondary-foreground/50"
          />
        </div>
      )}
    </div>
  );
}
