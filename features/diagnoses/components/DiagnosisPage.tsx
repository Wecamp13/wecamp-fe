"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";

import type { MedicalRecordArea } from "@/features/medical-records/types/medical-record.types";
import type { DiagnosisResponse } from "../types/diagnosis.types";

import DiagnosisList from "./DiagnosisList";
import DiagnosisFormDialog from "./DiagnosisFormDialog";
import useDiagnosis from "../hooks/use-diagnosis";

type DiagnosisPageProps =
  | {
      area: MedicalRecordArea;
      context: "medical-record";
      medicalRecordId: string;
    }
  | {
      area: MedicalRecordArea;
      context: "appointment";
      medicalRecordId: string;
      appointmentId: string;
    };

function getAreaBase(area: MedicalRecordArea) {
  return area === "admin" ? "/admin" : "/clinic-admin";
}

export default function DiagnosisPage(props: DiagnosisPageProps) {
  const t = useTranslations("diagnoses");
  const areaBase = getAreaBase(props.area);
  const medicalRecordsPath = `${areaBase}/medical-records`;
  const appointmentsPath = `${areaBase}/appointments`;

  const isAppointmentContext = props.context === "appointment";

  const backHref = isAppointmentContext
    ? `${appointmentsPath}/${props.appointmentId}/medical-record`
    : `${medicalRecordsPath}/${props.medicalRecordId}`;

  const { useDeleteDiagnosis } = useDiagnosis();
  const deleteMutation = useDeleteDiagnosis(props.medicalRecordId);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "update">("create");
  const [editingDiagnosis, setEditingDiagnosis] = useState<DiagnosisResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DiagnosisResponse | null>(null);

  function openCreate() {
    setFormMode("create");
    setEditingDiagnosis(null);
    setFormOpen(true);
  }

  function openEdit(diagnosis: DiagnosisResponse) {
    setFormMode("update");
    setEditingDiagnosis(diagnosis);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.add({
        type: "success",
        title: t("delete.success_title"),
        description: t("delete.success_description"),
        priority: "high",
      });
      setDeleteTarget(null);
    } catch {
      toast.add({
        type: "error",
        title: t("delete.error_title"),
        description: t("delete.error_description"),
        priority: "high",
      });
    }
  }

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <Link
        href={backHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {isAppointmentContext
          ? t("back.appointment")
          : t("back.medical_record")}
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t("title")}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <Button
          type="button"
          onClick={openCreate}
          className="h-10 px-6"
        >
          <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
          {t("actions.add")}
        </Button>
      </div>

      <section className="min-w-0 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card sm:p-5">
        <DiagnosisList
          medicalRecordId={props.medicalRecordId}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      </section>

      <DiagnosisFormDialog
        medicalRecordId={props.medicalRecordId}
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        diagnosis={editingDiagnosis}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("delete.description", { name: deleteTarget?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              {t("delete.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending
                ? t("delete.deleting")
                : t("delete.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
