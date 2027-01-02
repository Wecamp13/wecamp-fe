import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useVaccinationRecord } from "../hooks/use-vaccination-records";
import type { VaccinationFields } from "../schemas/create-vaccination.schema";
import { MedicalRecordPicker } from "./MedicalRecordPicker";
import type { Area } from "../types/vaccination.types";
import { VaccinationDateField } from "./VaccinationDateField";

type EditOptions = { siteLocked: boolean; unchanged: boolean };

export function VaccinationForm<Payload>({ edit, form, userId, petId, area, onSave, onCancel, pending, checking, error }: {
  form: UseFormReturn<VaccinationFields, unknown, Payload>;
  edit?: EditOptions;
  area: Area;
  checking: boolean;
  userId: string;
  petId: string;
  onSave: (payload: Payload) => Promise<void>;
  onCancel: () => void;
  pending: boolean;
  error?: string;
}) {
  const t = useTranslations("vaccinations");
  const { control, register, formState: { errors } } = form;
  const [linkRequested, recordId] = useWatch({ control, name: ["linked", "medical_record_id"] });
  const linked = !edit && area === "admin" && linkRequested;
  const [administeredAt, nextDueAt] = useWatch({ control, name: ["administered_at", "next_due_at"] });
  const invalidDueDate = !!nextDueAt && nextDueAt <= administeredAt;
  const record = useVaccinationRecord(userId, petId, linked ? recordId : "");
  const blocked = pending || checking || edit?.unchanged || invalidDueDate || (linked && !!recordId && !record.isSuccess);
  const initial = form.formState.defaultValues;
  const remind = edit && administeredAt && administeredAt !== initial?.administered_at &&
    nextDueAt && nextDueAt === initial?.next_due_at && !invalidDueDate;

  function message(name: keyof VaccinationFields) {
    const key = errors[name]?.message;
    return key ? t(`create.${key}`) : undefined;
  }

  function textField(name: "vaccine_name" | "batch_number" | "notes" | "administering_clinic_name", label: string) {
    const id = "vaccination-" + name;
    const props = {
      ...register(name), id, "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? id + "-error" : undefined,
    };
    return (
      <div className="grid gap-1.5">
        <label htmlFor={id}>{label}{name === "vaccine_name" && " *"}</label>
        {name === "notes" ? <Textarea {...props} rows={3} /> :
          <Input {...props} required={name === "vaccine_name"} className="min-h-11" />}
        {errors[name] && <p id={id + "-error"} className="text-destructive">{message(name)}</p>}
      </div>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(values => {
      if (!blocked) return onSave(values);
    })} className="grid min-w-0 gap-4">
      <fieldset disabled={pending} className="grid min-w-0 gap-3">
        {textField("vaccine_name", t("vaccine_name"))}
        <div className="grid gap-3 sm:grid-cols-2">
          {(["administered_at", "next_due_at"] as const).map(name => (
            <Controller key={name} name={name} control={control} render={({ field }) => (
              <VaccinationDateField id={"vaccination-" + name} label={t(name)} inputRef={field.ref}
                value={field.value} required={name === "administered_at"} onChange={field.onChange}
                after={name === "next_due_at" ? administeredAt : undefined}
                error={name === "next_due_at" && invalidDueDate ? t("create.due") : message(name)} />
            )} />
          ))}
        </div>
        {remind && (
          <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
            {t("edit.reminder")}
          </p>
        )}
        {textField("batch_number", t("create.batch"))}
        {!edit && area === "admin" && <Controller name="linked" control={control} render={({ field }) => (
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <Checkbox checked={field.value} disabled={pending} onCheckedChange={checked => {
              field.onChange(checked);
              form.resetField("medical_record_id");
              form.clearErrors("administering_clinic_name");
            }} />
            {t("create.link")}
          </label>
        )} />}
        {edit?.siteLocked ? (
          <p className="rounded-lg bg-muted p-3 text-sm">
            {t("create.site", { name: initial?.administering_clinic_name || t("details.missing") })}
          </p>
        ) : linked ? (
          <>
            <Controller name="medical_record_id" control={control} render={({ field }) => (
              <MedicalRecordPicker userId={userId} petId={petId} value={field.value}
                onChange={field.onChange} error={message("medical_record_id")} />
            )} />
            {recordId && (record.isError ? (
              <div role="alert">
                {t("create.recordError")}
                <Button type="button" variant="outline" onClick={() => void record.refetch()}>{t("retry")}</Button>
              </div>
            ) : <p role="status">{record.data ? t("create.site", { name: record.data }) : t("create.loadingRecords")}</p>)}
          </>
        ) : area !== "clinic-admin" && textField("administering_clinic_name", t("location"))}
        {textField("notes", t("create.notes"))}
      </fieldset>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
        <Button type="button" className="min-h-11" variant="outline" disabled={pending} onClick={onCancel}>
          {t("create.cancel")}
        </Button>
        <Button type="submit" className="min-h-11" disabled={blocked}>
          {t(pending ? "create.saving" : edit ? "edit.save" : "create.save")}
        </Button>
      </div>
    </form>
  );
}
