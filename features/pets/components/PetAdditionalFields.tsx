import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useFormContext } from "react-hook-form";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { DatePickerField } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { genders, species, type PetFormValues } from "../schemas/create-pet.schema";

export function PetField({ name, unit }: { name: keyof PetFormValues; unit?: string }) {
  const t = useTranslations("pets.create");
  const edit = useTranslations("pets.edit");
  const labels = useTranslations("pets.species");
  const { control, register, resetField, formState: { errors } } = useFormContext<PetFormValues>();
  const required = name === "name" || name === "species" || name === "species_other";
  const message = errors[name]?.message;
  const props = {
    id: name,
    "aria-invalid": !!message,
    "aria-describedby": message ? name + "-error" : undefined,
    "aria-required": required,
    className: "min-h-11 w-full rounded-xl text-base",
  };

  return (
    <Field className="gap-2">
      <FieldLabel htmlFor={name}>{unit ? edit("weight") : t(name)}{required && <span aria-hidden className="text-primary">*</span>}</FieldLabel>
      {name === "species" || name === "gender" ? (
        <Controller name={name} control={control} render={({ field }) => {
          const options = name === "species" ? species : ["", ...genders];
          const label = (value: string) => name === "species"
            ? (value === "Other" ? t("Other") : labels(value))
            : t(value || "unset");
          return (
            <Select value={field.value ?? null} onValueChange={(value) => {
              field.onChange(value);
              if (name === "species" && value !== "Other") resetField("species_other");
            }}>
              <SelectTrigger {...props} ref={field.ref} onBlur={field.onBlur}>
                <SelectValue>{field.value ? label(field.value) : t(name === "species" ? "pick" : "unset")}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {options.map((value) => <SelectItem key={value} value={value}>{label(value)}</SelectItem>)}
              </SelectContent>
            </Select>
          );
        }} />
      ) : unit ? (
        <div className="relative">
          <Input {...props} {...register(name)} inputMode="decimal" aria-label={t(name)}
            className="min-h-11 rounded-xl pr-12 text-base" />
          <span aria-hidden className="pointer-events-none absolute top-3 right-4 text-sm text-muted-foreground">{unit}</span>
        </div>
      ) : name === "notes" ? (
        <Textarea {...props} rows={3} {...register(name)} />
      ) : name === "date_of_birth" ? (
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <DatePickerField
              id={name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              placeholder={t("chooseDate")}
              ariaInvalid={!!message}
              ariaDescribedBy={message ? name + "-error" : undefined}
              maxDate={new Date().toISOString().slice(0, 10)}
              clearable
              clearLabel={t("clear")}
              className="rounded-xl text-base"
            />
          )}
        />
      ) : (
        <Input {...props} {...register(name)}
          inputMode={name === "weight" ? "decimal" : undefined}
          placeholder={name === "name" ? t("example") : undefined} />
      )}
      {message && <FieldError id={name + "-error"}>{t(message)}</FieldError>}
    </Field>
  );
}

export function PetAdditionalFields() {
  const t = useTranslations("pets.create");
  return (
    <details className="group rounded-xl border bg-background">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
        <ChevronDown aria-hidden className="size-4 shrink-0 group-open:rotate-180" />
        {t("additional")}
      </summary>
      <div className="grid gap-4 border-t bg-card p-4 sm:grid-cols-2">
        <PetField name="breed" />
        <PetField name="gender" />
        <PetField name="date_of_birth" />
        <PetField name="weight" />
        <div className="sm:col-span-2"><PetField name="color" /></div>
        <div className="sm:col-span-2"><PetField name="notes" /></div>
      </div>
    </details>
  );
}
