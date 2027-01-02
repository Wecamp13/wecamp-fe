"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldError as HookFormFieldError } from "react-hook-form";
import { Controller } from "react-hook-form";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";

import useDiagnosis from "../hooks/use-diagnosis";
import {
  createDiagnosisSchema,
} from "../schemas/diagnosis.schemas";
import type { CreateDiagnosisFormValues } from "../schemas/diagnosis.schemas";
import type { DiagnosisResponse } from "../types/diagnosis.types";

function translateFieldError(
  error: HookFormFieldError | undefined,
  t: (key: string) => string
): HookFormFieldError | undefined {
  if (!error?.message) {
    return error;
  }

  return {
    ...error,
    message: t(`validation.${error.message}`),
  };
}

interface Props {
  medicalRecordId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "update";
  diagnosis?: DiagnosisResponse | null;
}

export default function DiagnosisFormDialog(props: Props) {
  const t = useTranslations("diagnoses");
  const { useCreateDiagnosis, useUpdateDiagnosis } = useDiagnosis();
  const createMutation = useCreateDiagnosis(props.medicalRecordId);
  const updateMutation = useUpdateDiagnosis(props.medicalRecordId);

  const isUpdate = props.mode === "update";

  const form = useForm<CreateDiagnosisFormValues>({
    resolver: zodResolver(createDiagnosisSchema),
    defaultValues: { name: "", description: null, severity: null },
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = form;

  const isPending = isUpdate ? updateMutation.isPending : createMutation.isPending;
  const nameError = translateFieldError(errors.name, t);

  useEffect(() => {
    if (props.open) {
      if (isUpdate && props.diagnosis) {
        reset({
          name: props.diagnosis.name ?? "",
          description: props.diagnosis.description ?? null,
          severity: props.diagnosis.severity ?? null,
        });
      } else {
        reset({ name: "", description: null, severity: null });
      }
    } else {
      reset({ name: "", description: null, severity: null });
    }
  }, [props.open, props.diagnosis, isUpdate, reset]);

  async function onSubmit(values: CreateDiagnosisFormValues) {
    try {
      if (isUpdate && props.diagnosis) {
        await updateMutation.mutateAsync({
          id: props.diagnosis.id,
          payload: {
            name: values.name ?? "",
            description: values.description ?? null,
            severity: values.severity ?? null,
          },
        });
      } else {
        await createMutation.mutateAsync({
          name: values.name ?? "",
          description: values.description ?? null,
          severity: values.severity ?? null,
        });
      }
      toast.add({
        type: "success",
        title: t(
          isUpdate ? "form.update_success_title" : "form.create_success_title"
        ),
        description: t(
          isUpdate
            ? "form.update_success_description"
            : "form.create_success_description"
        ),
        priority: "high",
      });
      props.onOpenChange(false);
    } catch {
      toast.add({
        type: "error",
        title: t(isUpdate ? "form.update_error_title" : "form.create_error_title"),
        description: t(
          isUpdate ? "form.update_error_description" : "form.create_error_description"
        ),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {t(isUpdate ? "form.update_title" : "form.create_title")}
          </DialogTitle>
          <DialogDescription>
            {t(isUpdate ? "form.update_description" : "form.create_description")}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Field>
            <FieldLabel>{t("form.name")}</FieldLabel>
            <FieldContent>
              <Input
                {...register("name")}
                placeholder={t("form.name_placeholder")}
                disabled={isPending}
              />
            </FieldContent>
            <FieldError errors={nameError ? [nameError] : []} />
          </Field>

          <Field>
            <FieldLabel>{t("form.description")}</FieldLabel>
            <FieldContent>
              <Textarea
                {...register("description")}
                placeholder={t("form.description_placeholder")}
                disabled={isPending}
                className="min-h-[100px]"
              />
            </FieldContent>
            <FieldError errors={errors.description ? [errors.description] : []} />
          </Field>

          <Field>
            <FieldLabel>{t("form.severity")}</FieldLabel>
            <FieldContent>
              <Controller
                name="severity"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value ?? null}
                    onValueChange={(value) => {
                      field.onChange(value);
                    }}
                  >
                    <SelectTrigger disabled={isPending}>
                      <SelectValue placeholder={t("form.severity_placeholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MILD">{t("severity.mild")}</SelectItem>
                      <SelectItem value="MODERATE">
                        {t("severity.moderate")}
                      </SelectItem>
                      <SelectItem value="SEVERE">{t("severity.severe")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FieldContent>
            <FieldError errors={errors.severity ? [errors.severity] : []} />
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => props.onOpenChange(false)}
              disabled={isPending}
            >
              {t("form.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isPending || isSubmitting}
            >
              {isPending
                ? t("form.saving")
                : t(isUpdate ? "form.update" : "form.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
