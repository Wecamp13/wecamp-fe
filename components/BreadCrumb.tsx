"use client";
import React from "react";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useTranslations } from "next-intl";

export type BreadCrumbItem = {
  text: string;
  uri?: string;
};

export type BreadCrumbProps = {
  items?: BreadCrumbItem[];
};

export default function BreadCrumb(props?: BreadCrumbProps) {
  const t = useTranslations("index");
  const items = props?.items ?? [];
  // neu rong --> mac dinh page dashboard
  if (items.length === 0)
    return (
      <Breadcrumb className="pb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>{t("dashboard")}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    );
  return (
    <Breadcrumb className="pb-4">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/dashboard" />}>
            {t("dashboard")}
          </BreadcrumbLink>
        </BreadcrumbItem>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <React.Fragment key={`${item.uri ?? item.text}-${index}`}>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {isLast || !item.uri ? (
                  <BreadcrumbPage>{t(item.text)}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={item.uri} />}>
                    {t(item.text)}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
