"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { visits, type Visit } from "../api/visits";
import { toast } from "@/components/ui/toast";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatClinicServicePrice } from "@/features/clinic-services/utils/format-clinic-service-price";
import { withNextPath } from "@/features/auth/utils/get-redirect-path";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { ApiError } from "@/lib/errors";
import { useBooking } from "../hooks/use-booking";
import { useRefreshAppointments } from "../hooks/use-refresh-appointments";
import {
  createAppointmentSchema,
  today,
  type AppointmentRequest,
} from "../schemas/create-appointment.schema";
import { visitRequestPath } from "../utils/visit-request-path";

const field =
  "mt-2 block min-h-11 w-full rounded-lg border bg-background px-3 py-2 font-normal focus:ring-2 focus:ring-primary disabled:opacity-60";

/** A clinic and service chosen before the form opens. */
export type FixedBooking = {
  clinic: { id: string; name: string };
  service: { id: string; name: string; price: number };
};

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
  initialClinic = "",
  fixed,
  initialPet,
  visit,
  onSaved,
}: {
  userId: string;
  initialClinic?: string;
  fixed?: FixedBooking;
  /** Selected once the pets are loaded, if it is one of them. */
  initialPet?: string;
  visit?: Visit;
  onSaved?: () => void;
}) {
  const labels = useTranslations("visits");
  const [review, setReview] = useState<AppointmentRequest | null>(null);
  const router = useRouter();
  const refresh = useRefreshAppointments(userId);
  const update = useMutation({
    mutationFn: (changes: Parameters<typeof visits.edit>[1]) =>
      visits.edit(visit!.id, changes),
    onSuccess: async () => {
      await refresh();
      toast.add({ type: "success", description: labels("updated") });
      onSaved?.();
    },
    onError: () => {
      void refresh();
    },
  });
  const t = useTranslations("booking");
  const locale = useLocale();
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentRequest>({
    resolver: zodResolver(createAppointmentSchema),
    defaultValues: {
      clinic_id: fixed?.clinic.id ?? initialClinic,
      clinic_service_id: fixed?.service.id ?? visit?.clinic_service?.id ?? "",
      pet_id: visit?.pet.id ?? "",
      appointment_date: visit?.appointment_date ?? "",
      symptoms: visit?.symptoms ?? "",
      notes: visit?.notes ?? "",
    },
  });
  const clinicId = useWatch({ control, name: "clinic_id" });
  const { pets, clinics, services, create } = useBooking(
    userId,
    clinicId,
    !fixed,
  );
  const { isSuccess: sent, reset: resetCreate } = create;
  // Next.js can keep this page hidden after the redirect. Clear the sent
  // request then, so the next visit starts with an empty form.
  useEffect(() => {
    if (!sent) return;
    return () => {
      resetCreate();
      setReview(null);
      reset();
    };
  }, [sent, resetCreate, reset]);
  const petLoaded = pets.data?.some((pet) => pet.id === initialPet);
  useEffect(() => {
    if (initialPet && petLoaded && !getValues("pet_id"))
      setValue("pet_id", initialPet);
  }, [initialPet, petLoaded, getValues, setValue]);
  const clinicOptions = fixed ? [fixed.clinic] : clinics.data;
  const serviceOptions = fixed ? [fixed.service] : services.data;
  const busy = isSubmitting || create.isPending;
  const currency = new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    style: "currency",
    currency: "VND",
  });
  const available = clinicOptions?.some((c) => c.id === clinicId);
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

  if (create.isSuccess && fixed) return <p role="status">{t("received")}</p>;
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
    <section className={fixed ? "space-y-5" : "mx-auto max-w-2xl space-y-5"}>
      {fixed ? (
        <BookingIntro
          title={review ? labels("review") : t("requestTitle")}
          text={t(
            review
              ? "reviewIntro"
              : pets.data?.length === 0
                ? "petNeeded"
                : "intro",
          )}
        />
      ) : (
        <>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {visit ? labels("edit") : review ? labels("review") : t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("intro")}</p>
        </>
      )}
      {fixed && !review && <FixedBookingSummary {...fixed} />}
      {pets.isPending || (!fixed && clinics.isPending) ? (
        <p role="status">{t("loading")}</p>
      ) : pets.isError || (!fixed && clinics.isError) ? (
        retry(() => {
          if (pets.isError) void pets.refetch();
          if (clinics.isError) void clinics.refetch();
        })
      ) : !pets.data.length ? (
        <Link
          className={
            fixed
              ? buttonVariants({
                  className: "min-h-11 w-full rounded-lg sm:w-fit sm:px-8",
                })
              : "underline"
          }
          href={withNextPath(
            "/customer/pets/new",
            fixed && visitRequestPath(fixed.clinic.id, fixed.service.id),
          )}
        >
          {t("addPet")}
        </Link>
      ) : !clinicOptions?.length ? (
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
              !serviceOptions?.some((s) => s.id === values.clinic_service_id)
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
            className={
              fixed
                ? "grid gap-5 font-medium"
                : "grid gap-5 rounded-2xl border bg-card p-5 font-medium sm:p-8"
            }
          >
            {review && (
              <dl
                className={
                  fixed
                    ? "grid gap-4 break-words sm:grid-cols-2"
                    : "grid gap-4 break-words"
                }
              >
                {[
                  [
                    t("pet"),
                    pets.data.find((p) => p.id === review.pet_id)?.name,
                  ],
                  [
                    t("clinic"),
                    clinicOptions.find((c) => c.id === clinicId)?.name,
                  ],
                  [
                    t("service"),
                    serviceOptions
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
              </dl>
            )}
            <div
              className={
                review ? "hidden" : fixed ? "grid gap-5 sm:grid-cols-2" : "grid gap-5"
              }
            >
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
              {!fixed && (
                <>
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
                      {clinicOptions.map((c) => (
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
                </>
              )}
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
                {t(fixed ? "invalidRequest" : "invalid")}
              </p>
            )}
            {!!error && (
              <p role="alert" className="text-destructive">
                {visit && status === 409 ? labels("conflict") : t(failure)}
              </p>
            )}
            <div className="flex justify-between gap-3">
              {review && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 sm:px-8"
                  onClick={() => setReview(null)}
                >
                  {labels("back")}
                </Button>
              )}
              <Button
                type="submit"
                className={
                  review
                    ? "min-h-11 sm:px-8"
                    : fixed
                      ? "min-h-11 flex-1 sm:flex-none sm:px-8"
                      : "min-h-11 flex-1"
                }
                disabled={
                  busy ||
                  !available ||
                  (!fixed && services.isError) ||
                  !serviceOptions?.length ||
                  (!!review &&
                    !serviceOptions.some((s) => s.id === review.clinic_service_id))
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
            </div>
          </fieldset>
        </form>
      )}
    </section>
  );
}

export function BookingIntro({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="text-xl leading-8 font-bold">{title}</h2>
      <p className="mt-1 text-sm leading-[21px] text-muted-foreground">
        {text}
      </p>
    </div>
  );
}

export function FixedBookingSummary({ clinic, service }: FixedBooking) {
  const t = useTranslations("booking");
  const locale = useLocale();

  return (
    <div className="rounded-lg bg-secondary px-4 py-3 text-secondary-foreground [overflow-wrap:anywhere]">
      <p className="text-[13px] leading-[18px] text-muted-foreground">
        {t("clinicAndService")}
      </p>
      <p className="mt-0.5 font-semibold">
        {service.name} · {formatClinicServicePrice(service.price, locale)}
      </p>
      <p className="text-sm leading-[21px]">{clinic.name}</p>
    </div>
  );
}
