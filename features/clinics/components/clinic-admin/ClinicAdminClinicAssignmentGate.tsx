"use client";

import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { Button } from "@/components/ui/button";

import { useAssignedClinics } from "../../hooks/use-assigned-clinics";

export function ClinicAdminClinicAssignmentGate({
  clinicId,
  children,
}: {
  clinicId: string;
  children: ReactNode;
}) {
  const t = useTranslations("clinicServices.assignmentGate");
  const isValidClinicId = z.uuid().safeParse(clinicId).success;
  const query = useAssignedClinics({
    page: 1,
    limit: -1,
    sort_by: "name",
    sort_order: "ASC",
  });

  if (!isValidClinicId) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive"
      >
        {t("invalidClinic")}
      </div>
    );
  }

  if (query.isPending) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        <p role="status" className="text-sm">
          {t("loading")}
        </p>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="rounded-lg border bg-card p-6 text-center">
        <p role="alert" className="text-sm">
          {t("error")}
        </p>
        <Button
          type="button"
          className="mt-4 min-h-11"
          onClick={() => void query.refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  const isAssigned = query.data.items.some((clinic) => clinic.id === clinicId);

  if (!isAssigned) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive"
      >
        {t("notAssigned")}
      </div>
    );
  }

  return <>{children}</>;
}
