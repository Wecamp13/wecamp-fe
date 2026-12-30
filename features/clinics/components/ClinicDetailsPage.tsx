"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/errors";

import { useClinicDetails } from "../hooks/use-clinic-details";
import type { Clinic } from "../types/clinic.types";
import { formatClinicLocation } from "../utils/format-clinic-location";
import { ClinicDetailsSkeleton } from "./ClinicDetailsSkeleton";
import { PublicClinicServices } from "./PublicClinicServices";
import { ClinicLocationCard } from "./public/ClinicLocationCard";

const card = "rounded-lg border bg-card p-5 shadow-sm sm:p-6";
const messagePanel = `${card} text-center sm:p-12`;

function MessageLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("clinics.details");

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href="/clinics"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>
      {children}
    </section>
  );
}

export default function ClinicDetailsPage({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.details");
  const validId = z.uuid().safeParse(clinicId).success;
  const query = useClinicDetails(validId ? clinicId : "", { skipAuth: true });
  const { data, isPending, isError, isFetching, error } = query;

  const status = error instanceof ApiError ? error.statusCode : undefined;
  const unavailable = !validId || status === 400 || status === 404;

  if (unavailable) {
    return (
      <MessageLayout>
        <div className={messagePanel} role="status">
          <h1 className="text-lg font-semibold text-balance">
            {t(validId ? "notFound" : "invalid")}
          </h1>
          <p className="mt-2 text-sm leading-[21px] text-muted-foreground">
            {t("notFoundHint")}
          </p>
        </div>
      </MessageLayout>
    );
  }

  if (isPending || (isError && isFetching)) {
    return <ClinicDetailsSkeleton />;
  }

  if (isError) {
    return (
      <MessageLayout>
        <div className={messagePanel}>
          <p role="alert">{t("loadError")}</p>
          <Button
            className="mt-4 min-h-11 rounded-lg"
            onClick={() => void query.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      </MessageLayout>
    );
  }

  return (
    <article className="-mx-4 -mt-4 [overflow-wrap:anywhere] md:-mx-6 md:-mt-6">
      <ClinicHero clinic={data} />
      <div className="mx-auto grid w-full max-w-6xl items-start gap-6 px-4 pt-20 pb-8 sm:px-6 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8">
        <div className="flex min-w-0 flex-col gap-6">
          {data.description && (
            <section aria-labelledby="clinic-about-heading" className={card}>
              <h2
                id="clinic-about-heading"
                className="text-xl leading-8 font-semibold"
              >
                {t("about")}
              </h2>
              <p className="mt-3 max-w-[70ch] text-[15px] leading-[25px] whitespace-pre-wrap">
                {data.description}
              </p>
            </section>
          )}
          {/* Services come first on phones. */}
          <div className="order-first lg:order-none">
            <PublicClinicServices clinicId={clinicId} />
          </div>
        </div>
        <aside className="min-w-0 space-y-6">
          <ClinicContact clinic={data} />
          <ClinicLocationCard clinic={data} />
        </aside>
      </div>
    </article>
  );
}

function ClinicHero({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics.details");
  const location = formatClinicLocation(clinic);

  return (
    <header className="bg-primary text-primary-foreground">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-10 lg:px-8">
        <div className="min-w-0 lg:pb-10">
          <Breadcrumb aria-label={t("breadcrumb")}>
            <BreadcrumbList className="text-primary-foreground/80">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="hover:text-primary-foreground hover:underline"
                  render={<Link href="/clinics" />}
                >
                  {t("clinics")}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="text-primary-foreground">
                  {clinic.name}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-balance sm:text-3xl lg:mt-7">
            {clinic.name}
          </h1>
          <div className="mt-3 space-y-2 text-sm sm:text-base">
            {location && (
              <p className="flex items-start gap-2">
                <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
                <span>{location}</span>
              </p>
            )}
            {clinic.phone && (
              <p className="flex items-start gap-2">
                <Phone aria-hidden className="mt-1 size-4 shrink-0" />
                <span>{clinic.phone}</span>
              </p>
            )}
          </div>
          <a
            href="#services"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary-foreground px-5 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-foreground/90 focus-visible:ring-3 focus-visible:ring-primary-foreground/50 focus-visible:outline-none"
          >
            {t("chooseService")}
          </a>
        </div>
        <ClinicImage clinic={clinic} />
      </div>
    </header>
  );
}

function ClinicImage({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics.details");
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative -mb-14 aspect-[16/10] overflow-hidden rounded-lg border-4 border-card bg-secondary shadow-sm">
      {clinic.logo_url && !failed ? (
        <Image
          src={clinic.logo_url}
          alt={t("imageAlt", { name: clinic.name })}
          fill
          loading="eager"
          sizes="(max-width: 1023px) 100vw, 480px"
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

function ClinicContact({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics.details");
  const { phone, email, address, city } = clinic;

  if (!phone && !email && !address && !city) return null;

  return (
    <section aria-labelledby="clinic-contact-heading" className={card}>
      <h2
        id="clinic-contact-heading"
        className="text-xl leading-8 font-semibold"
      >
        {t("contact")}
      </h2>
      <dl className="mt-4 space-y-4">
        {phone && (
          <ContactRow icon={Phone} label={t("phone")}>
            <a
              href={`tel:${phone.replace(/\s/g, "")}`}
              className="underline underline-offset-2 hover:text-primary"
            >
              {phone}
            </a>
          </ContactRow>
        )}
        {email && (
          <ContactRow icon={Mail} label={t("email")}>
            <a
              href={`mailto:${email}`}
              className="underline underline-offset-2 hover:text-primary"
            >
              {email}
            </a>
          </ContactRow>
        )}
        {address && (
          <ContactRow icon={MapPin} label={t("address")}>
            {address}
          </ContactRow>
        )}
        {city && (
          <ContactRow icon={Building2} label={t("city")}>
            {city}
          </ContactRow>
        )}
      </dl>
    </section>
  );
}

function ContactRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[1rem_minmax(0,1fr)] gap-x-3">
      <dt className="col-span-2 grid grid-cols-subgrid items-center text-[13px] leading-[18px] text-muted-foreground">
        <Icon aria-hidden className="size-4 text-primary" />
        {label}
      </dt>
      <dd className="col-start-2 mt-0.5 text-[15px] leading-[22px]">
        {children}
      </dd>
    </div>
  );
}
