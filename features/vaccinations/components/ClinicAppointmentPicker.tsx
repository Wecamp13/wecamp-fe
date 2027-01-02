import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/errors";
import {
  type ClinicSelection, useCompletedVisits, useVaccinationClinics, useVisitRecord, visitLimit,
} from "../hooks/use-clinic-appointments";
import { VaccinationDateField } from "./VaccinationDateField";

export function ClinicAppointmentPicker({ userId, preferredClinicId, onSelect }: {
  userId: string;
  preferredClinicId?: string;
  onSelect: (selection: ClinicSelection) => void;
}) {
  const t = useTranslations("vaccinations");
  const v = useTranslations("visits");
  const format = useFormatter();
  const [choice, setChoice] = useState(preferredClinicId);
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState("");
  const clinics = useVaccinationClinics(userId);
  const active = clinics.isError ? [] : clinics.data ?? [];
  const clinic = active.length === 1 ? active[0] : active.find(item => item.id === choice);
  const visits = useCompletedVisits(userId, clinic?.id ?? "", page, from, to);
  const record = useVisitRecord();
  const invalid = !!from && !!to && from > to;
  const items = visits.data?.items ?? [];
  const pages = Math.ceil((visits.data?.meta.total ?? 0) / visitLimit);
  const visit = items.find(item => item.id === selected);

  function reset(nextPage = 1) {
    setPage(nextPage);
    setSelected("");
    record.reset();
  }

  const error = clinics.error ?? visits.error ?? record.error;
  const status = error instanceof ApiError ? error.statusCode : undefined;
  const message = status === 401 ? t("expired") : status === 403 ? t("create.clinicForbidden")
    : clinics.isError ? t("create.clinicsError") : visits.isError ? v("error")
    : status === 404 ? t("create.noVisitRecord") : t("create.recordError");

  return (
    <fieldset disabled={record.isPending} className="grid min-w-0 gap-4">
      {clinics.isPending ? <p role="status">{t("loading")}</p> : !clinics.isError && (
        !active.length ? <p role="status">{t("create.noActiveClinic")}</p> : active.length === 1 ? (
          <p className="font-medium wrap-anywhere">{clinic?.name}</p>
        ) : (
          <label className="grid gap-1.5 text-sm font-medium">
            {v("clinic")}
            <Select
              value={clinic?.id ?? ""}
              onValueChange={(id) => { setChoice(id ?? ""); reset(); }}
            >
              <SelectTrigger className="min-h-11 w-full">
                <SelectValue placeholder={t("create.chooseClinic")}>
                  {clinic?.name ?? t("create.chooseClinic")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">{t("create.chooseClinic")}</SelectItem>
                {active.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </label>
        )
      )}
      {clinic && <>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <VaccinationDateField id="visit-from" label={v("from_date")} value={from} required={false}
            inputRef={null} onChange={value => { setFrom(value); reset(); }} />
          <VaccinationDateField id="visit-to" label={v("to_date")} value={to} required={false}
            inputRef={null} onChange={value => { setTo(value); reset(); }} />
        </div>
        {invalid ? <p role="alert">{v("range")}</p> : visits.isPending ? <p role="status">{v("loading")}</p>
          : !visits.isError && (items.length ? (
            <div className="max-h-[38dvh] divide-y overflow-y-auto rounded-xl border">
              {items.map(item => (
                <label key={item.id} className="flex cursor-pointer items-center gap-3 p-3 hover:bg-muted has-checked:bg-muted">
                  <input type="radio" name="appointment" className="size-4 shrink-0 accent-primary"
                    checked={item.id === selected} onChange={() => { setSelected(item.id); record.reset(); }} />
                  <span className="min-w-0 text-sm wrap-anywhere text-muted-foreground">
                    <strong className="block text-base text-foreground">{item.pet.name} · {item.requested_by.full_name}</strong>
                    {[item.service_name_snapshot || item.clinic_service?.name,
                      format.dateTime(new Date(item.appointment_date), { dateStyle: "medium", timeZone: "UTC" })]
                      .filter(Boolean).join(" · ")}
                  </span>
                </label>
              ))}
            </div>
          ) : <p role="status">{v("empty")}</p>)}
        {!invalid && !visits.isError && (pages > 1 || page > 1) && (
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="outline" disabled={page <= 1}
              onClick={() => reset(page - 1)}>{t("create.previous")}</Button>
            <span>{page} / {Math.max(page, pages)}</span>
            <Button type="button" variant="outline" disabled={page >= pages}
              onClick={() => reset(page + 1)}>{t("create.next")}</Button>
          </div>
        )}
      </>}
      {error && <div role="alert" className="grid gap-2 text-sm text-destructive">
        {message}
        {(clinics.isError || visits.isError) && (
          <Button type="button" variant="outline" onClick={() => void (clinics.isError ? clinics : visits).refetch()}>
            {t("retry")}
          </Button>
        )}
      </div>}
      {clinic && <Button type="button" className="min-h-11 justify-self-end"
        disabled={!visit || invalid || visits.isError || visits.isFetching || record.isPending}
        onClick={() => visit && record.mutate(visit, { onSuccess: onSelect })}>
        {record.isPending ? t("create.loadingRecords") : t("create.nextStep")}
      </Button>}
    </fieldset>
  );
}
