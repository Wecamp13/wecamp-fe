"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

import { AdminClinicCreateForm } from "./AdminClinicCreateForm";

export function AdminClinicCreatePage() {
  const t = useTranslations("clinics.admin.create");

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <Link
          href="/admin/clinics"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t("back")}
        </Link>

        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      <AdminClinicCreateForm />
    </div>
  );
}
