"use client";

import { Fragment } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/** Breadcrumb for the primary header band. It always starts at the clinic list. */
export function ClinicBreadcrumb({
  parents = [],
  current,
}: {
  parents?: { label: string; href: string }[];
  current: string;
}) {
  const t = useTranslations("clinics.details");

  return (
    <Breadcrumb aria-label={t("breadcrumb")}>
      <BreadcrumbList className="text-primary-foreground/80">
        {[{ label: t("clinics"), href: "/clinics" }, ...parents].map((item) => (
          <Fragment key={item.href}>
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbLink
                className="hover:text-primary-foreground hover:underline"
                render={<Link href={item.href} />}
              >
                {item.label}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </Fragment>
        ))}
        <BreadcrumbItem className="min-w-0">
          <BreadcrumbPage className="text-primary-foreground">
            {current}
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
