"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CircleCheckIcon } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { User } from "../types/user.types";

interface ClinicAssignmentCardProps {
  hasSelectedRoles: boolean;
  hasSelectedClinicAdmin: boolean;
  createdClinicAdmin: User | null;
}

const PETCARE_PRIMARY = "#853653";
const PETCARE_PRIMARY_HOVER = "#6F2D45";

export default function ClinicAssignmentCard({
  hasSelectedRoles,
  hasSelectedClinicAdmin,
  createdClinicAdmin,
}: ClinicAssignmentCardProps) {
  const t = useTranslations("users");
  const router = useRouter();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("create.guidance.title")}</CardTitle>
        <CardDescription>{t("create.guidance.description")}</CardDescription>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        {createdClinicAdmin ? (
          <>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-50/70 p-4 dark:border-emerald-400/20 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <CircleCheckIcon
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                    {t("create.guidance.clinic.success.title")}
                  </h3>
                  <p className="text-sm text-emerald-800/80 dark:text-emerald-200/80">
                    {t("create.guidance.clinic.success.description", {
                      email: createdClinicAdmin.email,
                    })}
                  </p>
                </div>
              </div>
            </div>

            <Button
              type="button"
              className="w-full"
              style={{ backgroundColor: PETCARE_PRIMARY }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = PETCARE_PRIMARY_HOVER;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
              }}
              onClick={() => router.push("/admin/clinics")}
            >
              {t("create.guidance.clinic.success.button")}
            </Button>
          </>
        ) : hasSelectedClinicAdmin ? (
          <>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold">
                {t("create.guidance.clinic.title")}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t("create.guidance.clinic.description")}
              </p>
            </div>

            <div className="rounded-lg border border-border/40 bg-card p-4 shadow-sm dark:border-border dark:bg-card">
              <p className="text-sm">{t("create.guidance.clinic.next_step")}</p>
              <p className="mt-3 text-sm font-medium">
                {t("create.guidance.clinic.not_assigned")}
              </p>
            </div>
          </>
        ) : (
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">
              {t("create.guidance.general.title")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {hasSelectedRoles
                ? t("create.guidance.general.selected_description")
                : t("create.guidance.general.description")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
