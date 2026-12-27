"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import useMedicalRecord from "../hooks/use-medical-records";
import { updateMedicalRecordSchema } from "../schemas/medical-record.schemas";
import type { UpdateMedicalRecordSchema } from "../schemas/medical-record.schemas";

interface MedicalRecordUpdateDialogProps {
  recordId: string;
  examinationNotes: string | null;
  treatmentNotes: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MedicalRecordUpdateDialog({
  recordId,
  examinationNotes,
  treatmentNotes,
  open,
  onOpenChange,
}: MedicalRecordUpdateDialogProps) {
  const t = useTranslations("medical_records");
  const { useMedicalRecordUpdate } = useMedicalRecord();
  const updateMutation = useMedicalRecordUpdate();

  const form = useForm<UpdateMedicalRecordSchema>({
    resolver: zodResolver(updateMedicalRecordSchema),
    defaultValues: {
      examination_notes: "",
      treatment_notes: "",
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  const isPending = updateMutation.isPending;

  useEffect(() => {
    if (open) {
      reset({
        examination_notes: examinationNotes ?? "",
        treatment_notes: treatmentNotes ?? "",
      });
    } else {
      reset({
        examination_notes: "",
        treatment_notes: "",
      });
    }
  }, [open, examinationNotes, treatmentNotes, reset]);

  async function onSubmit(values: UpdateMedicalRecordSchema) {
    try {
      await updateMutation.mutateAsync({
        id: recordId,
        data: {
          examination_notes: values.examination_notes ?? null,
          treatment_notes: values.treatment_notes ?? null,
        },
      });
      toast.add({
        type: "success",
        title: t("dialog.success_title"),
        description: t("dialog.success_description"),
        priority: "high",
      });
      onOpenChange(false);
    } catch {
      toast.add({
        type: "error",
        title: t("dialog.error_title"),
        description: t("dialog.error_description"),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md sm:p-6">
        <DialogHeader>
          <DialogTitle>{t("dialog.title")}</DialogTitle>
          <DialogDescription>{t("dialog.description")}</DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6"
        >
          <Field>
            <FieldLabel>{t("fields.examination_notes")}</FieldLabel>
            <FieldContent>
              <Textarea
                {...register("examination_notes")}
                placeholder={t("fields.examination_notes_placeholder")}
                disabled={isPending}
                className="min-h-[120px]"
              />
            </FieldContent>
            <FieldError
              errors={
                errors.examination_notes
                  ? [errors.examination_notes]
                  : []
              }
            />
          </Field>

          <Field>
            <FieldLabel>{t("fields.treatment_notes")}</FieldLabel>
            <FieldContent>
              <Textarea
                {...register("treatment_notes")}
                placeholder={t("fields.treatment_notes_placeholder")}
                disabled={isPending}
                className="min-h-[120px]"
              />
            </FieldContent>
            <FieldError
              errors={
                errors.treatment_notes ? [errors.treatment_notes] : []
              }
            />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-border/30 text-primary hover:bg-secondary hover:text-primary dark:border-border/40 dark:text-secondary-foreground dark:hover:bg-primary/20 dark:hover:text-secondary-foreground"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              {t("buttons.cancel")}
            </Button>

            <Button
              type="submit"
              className="bg-primary text-primary-foreground hover:bg-primary/80"
              disabled={isPending || isSubmitting}
            >
              {isPending ? t("buttons.saving") : t("buttons.save_changes")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
