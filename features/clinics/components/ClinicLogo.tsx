"use client";

import { useState } from "react";
import { Stethoscope } from "lucide-react";

import type { Clinic } from "../types/clinic.types";

const sizes = {
  sm: {
    box: "size-11",
    icon: "size-5",
  },
  md: {
    box: "size-16 sm:size-20",
    icon: "size-7 sm:size-8",
  },
  lg: {
    box: "size-24 sm:size-32",
    icon: "size-10 sm:size-12",
  },
} as const;

export function ClinicLogo({
  clinic,
  size = "md",
}: {
  clinic: Pick<Clinic, "name" | "logo_url">;
  size?: keyof typeof sizes;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(clinic.logo_url) && !failed;
  const { box, icon } = sizes[size];

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted ${box}`}
    >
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
          className={`text-muted-foreground/50 ${icon}`}
        />
      )}
    </div>
  );
}
