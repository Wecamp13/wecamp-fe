"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { withNextPath } from "@/features/auth/utils/get-redirect-path";
import { useAuthStore } from "@/stores/use-auth-store";

import {
  Booking,
  BookingIntro,
  FixedBookingSummary,
  type FixedBooking,
} from "./AppointmentForm";
import { visitRequestPath } from "../utils/visit-request-path";

/** "Request a visit" for one service, on a page that guests can open too. */
export function VisitRequest(fixed: FixedBooking) {
  const t = useTranslations("booking");
  const { status, user, roles } = useAuthStore();
  const newPet = useSearchParams().get("pet") ?? undefined;

  if (status === "loading") {
    return (
      <div role="status" aria-busy="true" className="space-y-4">
        <span className="sr-only">{t("loading")}</span>
        <Skeleton className="h-8 w-48 motion-reduce:animate-none" />
        <Skeleton className="h-16 w-full motion-reduce:animate-none" />
        <Skeleton className="h-11 w-full motion-reduce:animate-none" />
      </div>
    );
  }

  if (status === "unauthenticated" || !user) {
    return (
      <div className="space-y-5">
        <BookingIntro title={t("requestTitle")} text={t("accountNeeded")} />
        <FixedBookingSummary {...fixed} />
        <Link
          href={withNextPath(
            "/register",
            visitRequestPath(fixed.clinic.id, fixed.service.id),
          )}
          className={buttonVariants({
            className: "min-h-11 w-full rounded-lg sm:w-fit sm:px-8",
          })}
        >
          {t("requestTitle")}
        </Link>
      </div>
    );
  }

  // Same rule as the booking page: ADMIN never books, others need CUSTOMER.
  if (!roles.includes("CUSTOMER") || roles.includes("ADMIN")) {
    return (
      <div className="space-y-5">
        <BookingIntro title={t("requestTitle")} text={t("ownersOnly")} />
        <FixedBookingSummary {...fixed} />
        <p role="status" className="rounded-lg bg-tertiary px-4 py-3 text-sm text-tertiary-foreground">
          {t("forbidden")}
        </p>
      </div>
    );
  }

  return (
    <Booking
      key={`${user.id}:${fixed.service.id}`}
      userId={user.id}
      fixed={fixed}
      initialPet={newPet}
    />
  );
}
