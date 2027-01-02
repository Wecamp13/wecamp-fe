"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { colors, visits, type Action } from "../api/visits";
import { useRefreshAppointments } from "../hooks/use-refresh-appointments";
import useAppointmentMedRecord from "@/features/medical-records/hooks/use-appointment-med-record";
import type { Viewer } from "./Appointments";
import { Booking } from "./AppointmentForm";

function actionButtonVariant(
  op: Action
): "default" | "outline" | "destructive" {
  switch (op) {
    case "approve":
    case "complete":
      return "default";
    case "reject":
      return "outline";
    case "cancel":
      return "destructive";
  }
}

function actionButtonClassName(op: Action): string | undefined {
  switch (op) {
    case "approve":
      return "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-800";
    case "reject":
      return "border-destructive text-destructive hover:bg-destructive/10 dark:border-destructive dark:text-destructive dark:hover:bg-destructive/20";
    default:
      return undefined;
  }
}

export function VisitDetails({
  viewer: v,
  id,
}: {
  viewer: Viewer;
  id: string;
}) {
  const t = useTranslations("visits");
  const locale = useLocale();
  const refresh = useRefreshAppointments(v.user);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState<Action>("approve");
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState(false);
  const valid = z.uuid().safeParse(id).success;
  const key = ["appointments", v.user, id];
  const detail = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => visits.get(id, signal),
    enabled: valid,
    retry: false,
  });
  const history = useQuery({
    queryKey: [...key, "history"],
    queryFn: ({ signal }) => visits.history(id, signal),
    enabled: !!detail.data,
    retry: false,
  });
  const { useAppointmentMedRecordDetail } = useAppointmentMedRecord();
  const medRecord = useAppointmentMedRecordDetail(id, {
    enabled: detail.data?.status === "COMPLETED",
  });
  const mutation = useMutation({
    mutationFn: () =>
      visits.act(
        id,
        action,
        action === "reject" || action === "cancel"
          ? reason.trim() || undefined
          : undefined
      ),
    retry: false,
    onSuccess: async () => {
      dialog.current?.close();
      toast.add({ type: "success", description: t("updated") });
      await refresh();
      if (action === "complete") {
        router.push(`${v.path}/${id}/medical-record`);
      }
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.statusCode === 409) {
        dialog.current?.close();
        await refresh();
      }
    },
  });
  const back = (
    <Link
      href={v.path}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {t(v.staff ? "work" : "mine")}
    </Link>
  );
  if (
    !valid ||
    (detail.error instanceof ApiError && detail.error.statusCode === 404)
  )
    return (
      <>
        {back}
        <p>{t("notFound")}</p>
      </>
    );
  if (detail.isError)
    return (
      <>
        {back}
        <Button onClick={() => detail.refetch()}>{t("retry")}</Button>
      </>
    );
  if (!detail.data) return <p role="status">{t("loading")}</p>;
  const a = detail.data;
  const owner = !v.staff && a.requested_by.id === v.user;
  const pending = a.status === "PENDING";
  const confirmed = a.status === "CONFIRMED";
  const completed = a.status === "COMPLETED";
  const isStaff = v.staff;
  const mrError =
    medRecord.error instanceof ApiError ? medRecord.error : undefined;
  const mrStatusCode = mrError?.statusCode;
  const mrNotFound = mrStatusCode === 404;
  const mrHasRecord = !!medRecord.data;
  const mrLookupFailed = !!mrError && !mrNotFound;
  const actions: Action[] = [];
  if (pending && v.staff) actions.push("approve", "reject");
  if ((pending && (owner || v.admin)) || (confirmed && (owner || v.staff)))
    actions.push("cancel");
  if (confirmed && v.staff) actions.push("complete");
  if (editing && owner && pending)
    return (
      <>
        <Button variant="outline" onClick={() => setEditing(false)}>
          {t("back")}
        </Button>
        <Booking
          userId={v.user}
          initialClinic={a.clinic.id}
          visit={a}
          onSaved={() => setEditing(false)}
        />
      </>
    );
  const info = [
    [t("clinic"), a.clinic.name],
    [t("owner"), a.requested_by.full_name],
    [t("service"), a.service_name_snapshot ?? a.clinic_service?.name],
    [t("date"), a.appointment_date.split("-").reverse().join("/")],
    [
      t("price"),
      a.service_price_snapshot == null
        ? null
        : new Intl.NumberFormat(locale, {
            style: "currency",
            currency: "VND",
          }).format(a.service_price_snapshot),
    ],
    [
      t("duration"),
      a.service_duration_snapshot == null
        ? null
        : t("minutes", { n: a.service_duration_snapshot }),
    ],
    [t("symptoms"), a.symptoms],
    [t("notes"), a.notes],
    [t("reviewer"), a.reviewed_by?.full_name],
    [
      t("reviewed"),
      a.reviewed_at && new Date(a.reviewed_at).toLocaleString(locale),
    ],
    [t("reason"), a.rejection_reason || a.cancellation_reason],
  ];
  const conflict =
    mutation.error instanceof ApiError && mutation.error.statusCode === 409;
  const panel = "rounded-2xl border bg-card p-6 shadow-sm";
  return (
    <>
      {back}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-bold">
          {t("details", { pet: a.pet.name })}
        </h1>
        <span
          className={
            "rounded-full px-3 py-1 text-sm font-semibold " + colors[a.status]
          }
        >
          {t(a.status)}
        </span>
      </div>
      {conflict && <p role="alert">{t("conflict")}</p>}
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className={panel}>
          <dl className="grid gap-6 sm:grid-cols-2">
            {info.map(
              ([label, value]) =>
                value != null && (
                  <div key={label}>
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-medium whitespace-pre-wrap break-words">
                      {value}
                    </dd>
                  </div>
                )
            )}
          </dl>
          <div className="mt-7 flex flex-wrap gap-3">
            {completed && (
              <>
                {medRecord.isLoading ? (
                  isStaff ? (
                    <Button disabled variant="outline" className="h-11">
                      {t("medicalRecord")}
                    </Button>
                  ) : null
                ) : mrLookupFailed ? (
                  <Button
                    variant="outline"
                    onClick={() => void medRecord.refetch()}
                    className="h-11"
                  >
                    {t("retry")}
                  </Button>
                ) : mrNotFound ? (
                  isStaff ? (
                    <Button
                      onClick={() =>
                        router.push(`${v.path}/${id}/medical-record`)
                      }
                      variant="default"
                      className="h-11"
                    >
                      <FileText className="size-4 mr-2" aria-hidden="true" />
                      {t("medicalRecordCreate")}
                    </Button>
                  ) : null
                ) : mrHasRecord ? (
                  <Button
                    onClick={() =>
                      router.push(`${v.path}/${id}/medical-record`)
                    }
                    variant="outline"
                    className="h-11 border-primary text-primary hover:bg-secondary hover:text-primary dark:border-primary dark:text-primary dark:hover:bg-primary/20"
                  >
                    <FileText className="size-4 mr-2" aria-hidden="true" />
                    {t("medicalRecord")}
                  </Button>
                ) : null}
              </>
            )}
            {owner && pending && (
              <Button onClick={() => setEditing(true)}>{t("edit")}</Button>
            )}
            {actions.map((op) => (
              <Button
                key={op}
                variant={actionButtonVariant(op)}
                className={actionButtonClassName(op)}
                disabled={mutation.isPending || detail.isFetching}
                onClick={() => {
                  mutation.reset();
                  setAction(op);
                  setReason("");
                  dialog.current?.showModal();
                }}
              >
                {t(op)}
              </Button>
            ))}
          </div>
        </section>
        <aside className={panel}>
          <h2 className="mb-5 text-lg font-semibold">{t("history")}</h2>
          {history.isError ? (
            <button onClick={() => history.refetch()}>{t("retry")}</button>
          ) : history.isPending ? (
            <p>{t("loading")}</p>
          ) : (
            <ol>
              {history.data.map((event) => (
                <li
                  key={event.id}
                  className="relative ml-2 border-l pb-6 pl-5 before:absolute before:top-1 before:-left-1.5 before:size-3 before:rounded-full before:bg-[#853653]"
                >
                  <strong>
                    {event.old_status && t(event.old_status) + " → "}
                    {t(event.new_status)}
                  </strong>
                  <p className="text-sm text-muted-foreground">
                    {event.changed_by?.full_name} ·{" "}
                    {new Date(event.created_at).toLocaleString(locale)}
                  </p>
                  <p className="break-words">{event.reason}</p>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="decision"
        className="m-auto w-110 max-w-[94vw] rounded-2xl bg-card p-6 text-foreground shadow-xl backdrop:bg-black/40"
        onCancel={(event) => {
          if (mutation.isPending) event.preventDefault();
        }}
      >
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!mutation.isPending) mutation.mutate();
          }}
        >
          <h2 id="decision" className="text-xl font-bold">
            {t(action)} · {a.pet.name}
          </h2>
          <p>
            {a.clinic.name} · {a.appointment_date}
          </p>
          {(action === "reject" || action === "cancel") && (
            <label className="block">
              {t(action === "reject" ? "required" : "optional")}
              <textarea
                className="mt-2 block w-full rounded-lg border p-3"
                maxLength={500}
                required={action === "reject"}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <small>{reason.length}/500</small>
            </label>
          )}
          {mutation.isError && <p role="alert">{t("invalid")}</p>}
          <div className="flex justify-end gap-3">
            <Button
              disabled={mutation.isPending}
              type="button"
              variant="outline"
              onClick={() => dialog.current?.close()}
            >
              {t("back")}
            </Button>
            <Button
              type="submit"
              disabled={
                mutation.isPending ||
                (action === "reject" &&
                  !z.string().trim().min(1).max(500).safeParse(reason).success)
              }
            >
              {t("confirm")}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
