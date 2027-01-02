"use client";

import { useTranslations } from "next-intl";
import { Inbox, TriangleAlert } from "lucide-react";

import { ApiError } from "@/lib/errors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import useDiagnosis from "../hooks/use-diagnosis";
import type { DiagnosisResponse } from "../types/diagnosis.types";
import type { DiagnosisSeverity } from "../types/diagnosis.types";
import { getSeverityClassName } from "../utils/diagnosis-severity";

type TFunction = ReturnType<typeof useTranslations>;

type DiagnosisListVariant = "default" | "compact";

function getSeverityLabel(t: TFunction, severity: DiagnosisSeverity | null) {
  switch (severity) {
    case "MILD":
      return t("severity.mild");
    case "MODERATE":
      return t("severity.moderate");
    case "SEVERE":
      return t("severity.severe");
    default:
      return t("severity.not_specified");
  }
}

function ListSkeleton({ compact }: { compact: boolean }) {
  const t = useTranslations("diagnoses");

  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">{t("list.loading")}</span>

      {Array.from({ length: compact ? 2 : 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="space-y-2 rounded-md border border-border/30 p-3"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-5 w-20 shrink-0 rounded-full" />
          </div>
          <Skeleton className="h-3.5 w-full" />
        </div>
      ))}
    </div>
  );
}

export default function DiagnosisList({
  medicalRecordId,
  variant = "default",
  onEdit,
  onDelete,
}: {
  medicalRecordId: string;
  variant?: DiagnosisListVariant;
  onEdit?: (diagnosis: DiagnosisResponse) => void;
  onDelete?: (diagnosis: DiagnosisResponse) => void;
}) {
  const t = useTranslations("diagnoses");
  const { useDiagnosisList } = useDiagnosis();
  const { data, isLoading, error, refetch } = useDiagnosisList(medicalRecordId);

  const compact = variant === "compact";
  const diagnoses = data ?? [];
  const statusCode = error instanceof ApiError ? error.statusCode : undefined;
  const forbidden = statusCode === 403;

  if (isLoading) {
    return <ListSkeleton compact={compact} />;
  }

  if (error) {
    return (
      <div
        className={`flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/5 ${
          compact ? "p-3" : "items-center p-5 text-center"
        }`}
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <TriangleAlert
            className="size-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <span role="alert">
            {forbidden ? t("list.forbidden") : t("list.error")}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="w-fit"
        >
          {t("list.retry")}
        </Button>
      </div>
    );
  }

  if (diagnoses.length === 0) {
    return (
      <div
        className={`flex items-center gap-2 rounded-md bg-muted/40 text-sm text-muted-foreground ${
          compact ? "px-3 py-3" : "justify-center px-4 py-6"
        }`}
      >
        <Inbox className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span>{t("list.empty")}</span>
      </div>
    );
  }

  return (
    <ul className="min-w-0 divide-y divide-border/50">
      {diagnoses.map((diagnosis, index) => {
        const name =
          diagnosis.name?.trim() || t("list.fallback_name", { index: index + 1 });
        const description = diagnosis.description?.trim();

        return (
          <li
            key={diagnosis.id}
            className={`min-w-0 ${compact ? "py-3 first:pt-0 last:pb-0" : "py-4 first:pt-0 last:pb-0"}`}
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <div className="min-w-0 flex-1 basis-60">
                <p
                  className={`break-words font-semibold text-foreground ${
                    compact ? "text-sm" : "text-base"
                  }`}
                >
                  <span className="sr-only">{t("list.name")}: </span>
                  {name}
                </p>

                <p
                  className={`mt-1 whitespace-pre-wrap break-words text-muted-foreground ${
                    compact ? "text-sm leading-5" : "text-sm leading-6"
                  }`}
                >
                  <span className="sr-only">{t("list.description")}: </span>
                  {description || t("list.no_description")}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Badge
                  variant="outline"
                  className={`shrink-0 ${getSeverityClassName(diagnosis.severity)}`}
                >
                  <span
                    className="size-1.5 rounded-full bg-current"
                    aria-hidden="true"
                  />
                  {getSeverityLabel(t, diagnosis.severity)}
                </Badge>

                {onEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(diagnosis)}
                  >
                    {t("actions.edit")}
                  </Button>
                )}

                {onDelete && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => onDelete(diagnosis)}
                  >
                    {t("actions.delete")}
                  </Button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
