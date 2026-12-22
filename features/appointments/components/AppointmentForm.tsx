"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { visits, type Visit } from "../api/visits";
import { toast } from "@/components/ui/toast";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { ApiError } from "@/lib/errors";
import { useBooking } from "../hooks/use-booking";
import {
  createAppointmentSchema,
  today,
  type AppointmentRequest,
} from "../schemas/create-appointment.schema";

const field =
  "mt-2 block min-h-11 w-full rounded-lg border bg-background px-3 py-2 font-normal focus:ring-2 focus:ring-primary disabled:opacity-60";

export function AppointmentForm({ initialClinic }: { initialClinic: string }) {
  const t = useTranslations("booking");
  const profile = useProfileIdentity();
  if (profile.isPending) return <p role="status">{t("loading")}</p>;
  if (profile.isError) {
    return profile.error instanceof ApiError &&
      profile.error.statusCode === 401 ? (
      <Link className="underline" href="/login">
        {t("login")}
      </Link>
    ) : (
      <Button onClick={() => profile.refetch()}>{t("retry")}</Button>
    );
  }
  const { id, roles } = profile.data;
  if (!roles.includes("CUSTOMER") || roles.includes("ADMIN"))
    return <p role="alert">{t("forbidden")}</p>;
  return <Booking key={id} userId={id} initialClinic={initialClinic} />;
}

export function Booking({
  userId,
  initialClinic,
  visit,
  onSaved,
}: {
  userId: string;
  initialClinic: string;
  visit?: Visit;
  onSaved?: () => void;
}) {
  const labels = useTranslations("visits");
  const [review, setReview] = useState<AppointmentRequest | null>(null);
  const router = useRouter();
  const cache = useQueryClient();
  const update = useMutation({
    mutationFn: (changes: Parameters<typeof visits.edit>[1]) =>
      visits.edit(visit!.id, changes),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["appointments", userId] });
      toast.add({ type: "success", description: labels("updated") });
      onSaved?.();
    },
    onError: () => {
      void cache.invalidateQueries({ queryKey: ["appointments", userId] });
    },
  });
  const t = useTranslations("booking");
  const locale = useLocale();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentRequest>({
    resolver: zodResolver(createAppointmentSchema),
    defaultValues: {
      clinic_id: initialClinic,
      clinic_service_id: visit?.clinic_service?.id ?? "",
      pet_id: visit?.pet.id ?? "",
      appointment_date: visit?.appointment_date ?? "",
      symptoms: visit?.symptoms ?? "",
      notes: visit?.notes ?? "",
    },
  });
  const clinicId = useWatch({ control, name: "clinic_id" });
  const { pets, clinics, services, create } = useBooking(userId, clinicId);
  const busy = isSubmitting || create.isPending;
  const currency = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    style: "currency",
    currency: "VND",
  });
  const available = clinics.data?.some((c) => c.id === clinicId);
  const error = update.error || create.error;
  const status = error instanceof ApiError ? error.statusCode : undefined;
  const failure =
    status === 409
      ? "duplicate"
      : status === 422
        ? "inactive"
        : status === 404
          ? "missing"
          : "failed";
  const retry = (reload: () => void) => (
    <div role="alert" className="space-y-2">
      <p>{t("unavailable")}</p>
      <Button type="button" variant="outline" onClick={reload}>
        {t("retry")}
      </Button>
    </div>
  );

  if (create.isSuccess) {
    return (
      <section
        role="status"
        className="mx-auto max-w-xl space-y-4 rounded-2xl border bg-card p-8"
      >
        <h1 className="text-2xl font-semibold">{t("received")}</h1>
        <p>{t("pending")}</p>
        <p>
          {create.data.service_name_snapshot} · {create.data.appointment_date}
        </p>
        <p className="break-all text-sm">
          {t("reference")} {create.data.id}
        </p>
        <Link className="inline-block underline" href="/customer/pets">
          {t("pets")}
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl font-semibold">
        {visit ? labels("edit") : review ? labels("review") : t("title")}
      </h1>
      <p className="text-muted-foreground">{t("intro")}</p>
      {pets.isPending || clinics.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : pets.isError || clinics.isError ? (
        retry(() => {
          if (pets.isError) void pets.refetch();
          if (clinics.isError) void clinics.refetch();
        })
      ) : !pets.data.length ? (
        <Link className="underline" href="/customer/pets/new">
          {t("addPet")}
        </Link>
      ) : !clinics.data.length ? (
        <p>{t("noClinics")}</p>
      ) : (
        <form
          noValidate
          onChange={() => {
            if (create.isError) create.reset();
          }}
          onSubmit={handleSubmit(async (values) => {
            if (
              busy ||
              !available ||
              !services.data?.some((s) => s.id === values.clinic_service_id)
            )
              return;
            if (visit) {
              const changes: Parameters<typeof visits.edit>[1] = {};
              if (values.pet_id !== visit.pet.id)
                changes.pet_id = values.pet_id;
              if (values.clinic_service_id !== visit.clinic_service?.id)
                changes.clinic_service_id = values.clinic_service_id;
              if (values.appointment_date !== visit.appointment_date)
                changes.appointment_date = values.appointment_date;
              for (const k of ["symptoms", "notes"] as const) {
                if ((values[k] || null) !== visit[k])
                  changes[k] = values[k] || null;
              }
              if (!Object.keys(changes).length) return onSaved?.();
              return update.mutateAsync(changes).catch(() => undefined);
            }
            if (!review) {
              setReview(values);
              return;
            }
            await create
              .mutateAsync(values)
              .then((a) => router.replace("/customer/appointments/" + a.id))
              .catch(() => setReview(null));
          })}
        >
          <fieldset
            disabled={busy}
            className="grid gap-5 rounded-2xl border bg-card p-5 font-medium sm:p-8"
          >
            {review && (
              <dl className="grid gap-4 break-words">
                {[
                  [
                    t("pet"),
                    pets.data.find((p) => p.id === review.pet_id)?.name,
                  ],
                  [
                    t("clinic"),
                    clinics.data.find((c) => c.id === clinicId)?.name,
                  ],
                  [
                    t("service"),
                    services.data
                      ?.filter((s) => s.id === review.clinic_service_id)
                      .map((s) => s.name + " · " + currency.format(s.price))
                      .join("") || t("inactive"),
                  ],
                  [
                    t("date"),
                    review.appointment_date.split("-").reverse().join("/"),
                  ],
                  [t("symptoms"), review.symptoms],
                  [t("notes"), review.notes],
                ].map(
                  ([key, value]) =>
                    value && (
                      <div key={key}>
                        <dt className="text-sm text-muted-foreground">{key}</dt>
                        <dd>{value}</dd>
                      </div>
                    ),
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReview(null)}
                >
                  {labels("back")}
                </Button>
              </dl>
            )}
            <div className={review ? "hidden" : "grid gap-5"}>
              <label>
                {t("pet")}
                <select
                  className={field}
                  required
                  aria-invalid={!!errors.pet_id}
                  {...register("pet_id")}
                >
                  <option value="">{t("choose")}</option>
                  {pets.data.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name} · {pet.species}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("clinic")}
                <select
                  className={field}
                  required
                  disabled={!!visit}
                  aria-invalid={!!errors.clinic_id}
                  {...register("clinic_id", {
                    onChange: () => setValue("clinic_service_id", ""),
                  })}
                >
                  <option value="">{t("choose")}</option>
                  {clinics.data.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {clinicId && !available && <p role="alert">{t("missing")}</p>}
              {available &&
                (services.isPending ? (
                  <p role="status">{t("loading")}</p>
                ) : services.isError ? (
                  retry(() => void services.refetch())
                ) : !services.data.length ? (
                  <p role="status">{t("noServices")}</p>
                ) : (
                  <label>
                    {t("service")}
                    <select
                      key={clinicId}
                      className={field}
                      required
                      aria-invalid={!!errors.clinic_service_id}
                      {...register("clinic_service_id")}
                    >
                      <option value="">{t("choose")}</option>
                      {services.data.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {currency.format(s.price)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              <label>
                {t("date")}
                <input
                  className={field}
                  required
                  type="date"
                  min={today()}
                  aria-invalid={!!errors.appointment_date}
                  {...register("appointment_date")}
                />
              </label>
              {(["symptoms", "notes"] as const).map((key) => (
                <label key={key}>
                  {t(key)}
                  <textarea
                    rows={3}
                    className={field}
                    maxLength={1000}
                    {...register(key)}
                  />
                </label>
              ))}
            </div>
            {!!Object.keys(errors).length && (
              <p role="alert" className="text-destructive">
                {t("invalid")}
              </p>
            )}
            {!!error && (
              <p role="alert" className="text-destructive">
                {visit && status === 409 ? labels("conflict") : t(failure)}
              </p>
            )}
            <Button
              type="submit"
              className="min-h-11"
              disabled={
                busy ||
                !available ||
                services.isError ||
                !services.data?.length ||
                (!!review &&
                  !services.data.some((s) => s.id === review.clinic_service_id))
              }
            >
              {busy
                ? t("sending")
                : visit
                  ? labels("save")
                  : review
                    ? t("submit")
                    : labels("review")}
            </Button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
