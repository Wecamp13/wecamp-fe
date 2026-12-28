import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useVaccinationRecords } from "../hooks/use-vaccination-records";

export function MedicalRecordPicker({ userId, petId, value, onChange, error }: {
  userId: string;
  petId: string;
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const [page, setPage] = useState(1);
  const t = useTranslations("vaccinations");
  const format = useFormatter();
  const records = useVaccinationRecords(userId, petId, page);

  function changePage(next: number) {
    onChange("");
    setPage(next);
  }

  if (records.isError) return (
    <div role="alert">
      {t("create.recordError")}
      <Button type="button" variant="outline" onClick={() => void records.refetch()}>{t("retry")}</Button>
    </div>
  );
  if (!records.data) return <p role="status">{t("create.loadingRecords")}</p>;
  const { items, meta } = records.data;
  return (
    <div className="grid gap-2">
      {items.length ? (
        <label className="grid gap-1.5">
          {t("create.record")} *
          <select className="min-h-11 w-full rounded-lg border bg-background px-2"
            value={value} onChange={event => onChange(event.target.value)}
            aria-invalid={!!error} aria-describedby={error ? "record-error" : undefined}>
            <option value="">{t("create.selectRecord")}</option>
            {items.map(item => (
              <option key={item.id} value={item.id}>
                {format.dateTime(new Date(item.examined_at), { dateStyle: "medium", timeStyle: "short" })}
                {" · "}{item.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
      ) : <p role="status">{t("create.noRecords")}</p>}
      {error && <p id="record-error" role="alert" className="text-destructive">{error}</p>}
      {meta.total_pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" disabled={page === 1}
            onClick={() => changePage(page - 1)}>{t("create.previous")}</Button>
          <span>{page} / {meta.total_pages}</span>
          <Button type="button" variant="outline" disabled={page >= meta.total_pages}
            onClick={() => changePage(page + 1)}>{t("create.next")}</Button>
        </div>
      )}
    </div>
  );
}
