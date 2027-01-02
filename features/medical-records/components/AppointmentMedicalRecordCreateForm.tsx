"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import type { FieldError, UseFormProps } from "react-hook-form";
import { useTranslations, useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  Minus,
  Loader2,
  FileText,
  ClipboardList,
  AlertCircle,
} from "lucide-react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import ErrorInput from "@/components/ErrorInput";
import { toast } from "@/components/ui/toast";

import useAppointmentMedRecord from "../hooks/use-appointment-med-record";
import { visits } from "@/features/appointments/api/visits";
import { createAppointmentMedRecordSchema } from "../schemas/medical-record.schemas";
import type { CreateAppointmentMedicalRecordRequest } from "../types/appointment-med-record.types";

const PETCARE_PRIMARY = "#853653";

type MedRecordFormValues = {
  examination_notes: string | null | undefined;
  treatment_notes: string | null | undefined;
  diagnoses: Array<{
    name: string;
    description: string | null | undefined;
    severity: "MILD" | "MODERATE" | "SEVERE" | null | undefined;
  }>;
};

function translateFieldError(
  error: FieldError | undefined,
  t: (key: string) => string
): FieldError | undefined {
  if (!error?.message) {
    return error;
  }

  return {
    ...error,
    message: t(`validation.${error.message}`),
  };
}

function formatAppointmentDate(value: string | undefined, locale: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "medium",
  }).format(date);
}

export default function AppointmentMedicalRecordCreateForm({
  appointmentId,
}: {
  appointmentId: string;
}) {
  const t = useTranslations("medical_records.appointment.create");
  const locale = useLocale();
  const [hasRecord, setHasRecord] = useState(false);

  const { useAppointmentMedRecordCreate } = useAppointmentMedRecord();
  const createMutation = useAppointmentMedRecordCreate();

  const appointmentQuery = useQuery({
    queryKey: ["appointment-med-record-create", appointmentId],
    queryFn: ({ signal }) => visits.get(appointmentId, signal),
    enabled: !!appointmentId,
    retry: false,
  });

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<MedRecordFormValues>({
    resolver: zodResolver(createAppointmentMedRecordSchema) as NonNullable<
      UseFormProps<MedRecordFormValues>["resolver"]
    >,
    defaultValues: {
      examination_notes: "",
      treatment_notes: "",
      diagnoses: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "diagnoses",
  });

  const diagnoses = useWatch({
    control,
    name: "diagnoses",
  });

  const appointment = appointmentQuery.data;
  const isPending = createMutation.isPending;

  const petName = appointment?.pet?.name?.trim();
  const clinicName = appointment?.clinic?.name?.trim();
  const appointmentDate = appointment?.appointment_date;
  const appointmentStatus = appointment?.status;

  function onSubmit(data: MedRecordFormValues) {
    const payload: CreateAppointmentMedicalRecordRequest = {
      examination_notes: data.examination_notes ?? null,
      treatment_notes: data.treatment_notes ?? null,
      diagnoses: data.diagnoses.map((d) => ({
        name: d.name,
        description: d.description ?? null,
        severity: d.severity ?? null,
      })),
    };
    createMutation.mutate(
      { appointmentId, data: payload },
      {
        onSuccess: () => {
          setHasRecord(true);
          toast.add({
            type: "success",
            description: t("save_success"),
            priority: "high",
          });
        },
        onError: () => {
          toast.add({
            type: "error",
            description: t("save_error"),
            priority: "high",
          });
        },
      }
    );
  }

  function addDiagnosis() {
    append({ name: "", description: null, severity: null });
  }

  function removeDiagnosis(index: number) {
    remove(index);
  }

  if (appointmentQuery.isLoading) {
    return (
      <div className="customer-shell min-h-screen bg-background">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    );
  }

  if (appointmentQuery.isError || !appointment) {
    return (
      <div className="customer-shell min-h-screen bg-background">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="space-y-4 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <h2 className="text-xl font-bold text-foreground">
              {t("load_error")}
            </h2>
            <p className="text-muted-foreground">
              {t("load_error_description")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>{t("pet_info")}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("pet_name")}
                </dt>
                <dd className="text-sm font-medium text-foreground">
                  {petName || t("not_available")}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("clinic_name")}
                </dt>
                <dd className="text-sm font-medium text-foreground">
                  {clinicName || t("not_available")}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("appointment_date")}
                </dt>
                <dd className="text-sm font-medium text-foreground">
                  {formatAppointmentDate(appointmentDate, locale)}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("appointment_status")}
                </dt>
                <dd className="text-sm font-medium text-foreground">
                  {appointmentStatus || t("not_available")}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 mt-6"
          noValidate
        >
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>{t("examination_section")}</CardTitle>
              <CardDescription>{t("examination_description")}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-6">
              <div className="space-y-1.5">
                <Label
                  htmlFor="examination_notes"
                  className="text-sm font-semibold"
                >
                  {t("examination_notes")}
                </Label>
                <Textarea
                  id="examination_notes"
                  placeholder={t("examination_notes_placeholder")}
                  {...register("examination_notes")}
                  disabled={isPending}
                />
                <ErrorInput inputError={errors.examination_notes} />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="treatment_notes"
                  className="text-sm font-semibold"
                >
                  {t("treatment_notes")}
                </Label>
                <Textarea
                  id="treatment_notes"
                  placeholder={t("treatment_notes_placeholder")}
                  {...register("treatment_notes")}
                  disabled={isPending}
                />
                <ErrorInput inputError={errors.treatment_notes} />
              </div>

              <section className="space-y-4">
                {/* Section header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {t("diagnoses")}
                      </h3>
                      {fields.length > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-secondary px-1.5 text-xs font-semibold text-primary">
                          {fields.length}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("no_diagnoses_hint")}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addDiagnosis}
                    disabled={isPending}
                    className="h-9 w-full sm:w-auto"
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    {t("add_diagnosis")}
                  </Button>
                </div>

                {/* Diagnosis list */}
                {fields.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary">
                      <ClipboardList className="h-5 w-5 text-primary" />
                    </div>

                    <p className="text-sm font-medium text-foreground">
                      {t("diagnoses")}
                    </p>

                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                      {t("no_diagnoses_hint")}
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addDiagnosis}
                      disabled={isPending}
                      className="mt-4"
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      {t("add_diagnosis")}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {fields.map((field, index) => (
                      <div
                        key={field.id}
                        className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/30 sm:p-5"
                      >
                        {/* Diagnosis header */}
                        <div className="mb-4 flex items-center justify-between border-b border-border/70 pb-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-primary">
                              <ClipboardList className="h-4 w-4" />
                            </div>

                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                {t("diagnosis_name")} #
                                {String(index + 1).padStart(2, "0")}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {t("diagnosis_severity")}
                              </p>
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeDiagnosis(index)}
                            disabled={isPending}
                            className="h-8 gap-1.5 px-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Minus className="h-4 w-4" />
                            <span className="hidden sm:inline">
                              {t("remove_diagnosis")}
                            </span>
                          </Button>
                        </div>

                        {/* Diagnosis fields */}
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
                            {/* Diagnosis name */}
                            <div className="space-y-1.5">
                              <Label
                                htmlFor={`diagnoses.${index}.name`}
                                className="text-sm font-medium"
                              >
                                {t("diagnosis_name")}
                              </Label>

                              <Input
                                id={`diagnoses.${index}.name`}
                                placeholder={t("diagnosis_name_placeholder")}
                                {...register(`diagnoses.${index}.name`)}
                                disabled={isPending}
                                className="h-10"
                              />

                              <ErrorInput
                                inputError={translateFieldError(
                                  errors.diagnoses?.[index]?.name,
                                  t
                                )}
                              />
                            </div>

                            {/* Severity */}
                            <div className="space-y-1.5">
                              <Label
                                htmlFor={`diagnoses.${index}.severity`}
                                className="text-sm font-medium"
                              >
                                {t("diagnosis_severity")}
                              </Label>

                              <Select
                                value={diagnoses?.[index]?.severity ?? ""}
                                onValueChange={(value) =>
                                  setValue(
                                    `diagnoses.${index}.severity`,
                                    value as "MILD" | "MODERATE" | "SEVERE",
                                    {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    }
                                  )
                                }
                                disabled={isPending}
                              >
                                <SelectTrigger
                                  id={`diagnoses.${index}.severity`}
                                  className="h-10 w-full"
                                >
                                  <SelectValue
                                    placeholder={t("severity_select")}
                                  />
                                </SelectTrigger>

                                <SelectContent>
                                  <SelectItem value="MILD">
                                    {t("severity_mild")}
                                  </SelectItem>
                                  <SelectItem value="MODERATE">
                                    {t("severity_moderate")}
                                  </SelectItem>
                                  <SelectItem value="SEVERE">
                                    {t("severity_severe")}
                                  </SelectItem>
                                </SelectContent>
                              </Select>

                              <ErrorInput
                                inputError={errors.diagnoses?.[index]?.severity}
                              />
                            </div>
                          </div>

                          {/* Description */}
                          <div className="space-y-1.5">
                            <Label
                              htmlFor={`diagnoses.${index}.description`}
                              className="text-sm font-medium"
                            >
                              {t("diagnosis_description")}
                            </Label>

                            <Textarea
                              id={`diagnoses.${index}.description`}
                              placeholder={t(
                                "diagnosis_description_placeholder"
                              )}
                              {...register(`diagnoses.${index}.description`)}
                              disabled={isPending}
                              className="min-h-[88px] resize-y"
                            />

                            <ErrorInput
                              inputError={
                                errors.diagnoses?.[index]?.description
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row justify-end gap-3 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {}}
                disabled={isPending || hasRecord}
                className="h-10 px-6"
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={isPending || hasRecord}
                className="h-10 px-6 text-sm font-medium whitespace-nowrap"
                style={{ backgroundColor: PETCARE_PRIMARY }}
              >
                {isPending ? (
                  <>
                    <Loader2
                      className="h-4 w-4 mr-2 animate-spin"
                      aria-hidden="true"
                    />
                    {t("saving")}
                  </>
                ) : (
                  t("save")
                )}
              </Button>
            </CardFooter>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>{t("follow_up_actions")}</CardTitle>
              <CardDescription>{t("follow_up_description")}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!hasRecord}
                  onClick={() => {
                    toast.add({
                      type: "info",
                      description: t("vaccination_unavailable"),
                      priority: "high",
                    });
                  }}
                  className="h-10 px-6"
                >
                  <FileText className="h-4 w-4 mr-2" aria-hidden="true" />
                  {t("vaccination")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!hasRecord}
                  onClick={() => {
                    toast.add({
                      type: "info",
                      description: t("prescription_unavailable"),
                      priority: "high",
                    });
                  }}
                  className="h-10 px-6"
                >
                  <ClipboardList className="h-4 w-4 mr-2" aria-hidden="true" />
                  {t("prescription")}
                </Button>
              </div>
              {!hasRecord && (
                <p className="text-sm text-muted-foreground">
                  {t("save_first_hint")}
                </p>
              )}
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}
