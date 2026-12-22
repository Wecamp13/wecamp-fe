"use client";

import { useState } from "react";
import { Stethoscope } from "lucide-react";

import type { Clinic } from "../types/clinic.types";

export function ClinicLogo({
  clinic,
}: {
  clinic: Pick<Clinic, "name" | "logo_url">;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(clinic.logo_url) && !failed;

  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted sm:size-20">
      {showImage ? (
        // Clinic logos can come from hosts outside the Next.js image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={clinic.logo_url ?? undefined}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Stethoscope
          aria-hidden
          className="size-7 text-muted-foreground/50 sm:size-8"
        />
      )}
    </div>
  );
}
