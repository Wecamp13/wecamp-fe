"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Ban,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
} from "lucide-react";
import {
  appointmentStatuses,
  type AppointmentStatus,
  type DashboardRange,
} from "../api/dashboard-api";
import { useDashboard } from "../hooks/use-dashboard";
import { DashboardRangeFilter } from "./DashboardRangeFilter";

const statusColors: Record<AppointmentStatus, string> = {
  PENDING: "bg-[#FFF0C9] dark:bg-[#654000]",
  CONFIRMED: "bg-[#E4F3EA] dark:bg-[#20543E]",
  REJECTED: "bg-[#FBE8EC] dark:bg-[#87283C]",
  CANCELLED: "bg-[#F0EDF2] dark:bg-[#504858]",
  COMPLETED: "bg-[#E8EFFA] dark:bg-[#2C456F]",
};

const statusBarColors: Record<AppointmentStatus, string> = {
  PENDING: "bg-[#F2C14E] dark:bg-[#B87D14]",
  CONFIRMED: "bg-[#5DBB87] dark:bg-[#35906A]",
  REJECTED: "bg-[#E57A8F] dark:bg-[#BD4560]",
  CANCELLED: "bg-[#ABA1B5] dark:bg-[#7D7289]",
  COMPLETED: "bg-[#6F9BDB] dark:bg-[#4A72B5]",
};

const statusTones: Record<AppointmentStatus, string> = {
  PENDING: "text-[#654000] dark:text-[#FFF0C9]",
  CONFIRMED: "text-[#20543E] dark:text-[#E4F3EA]",
  REJECTED: "text-[#87283C] dark:text-[#FBE8EC]",
  CANCELLED: "text-[#504858] dark:text-[#F0EDF2]",
  COMPLETED: "text-[#2C456F] dark:text-[#E8EFFA]",
};

function shortDate(value: string, locale: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00+07:00`);
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(date);
}

function localDateTime(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}

function WidgetLoadingState({ label }: { label: string }) {
  return (
    <p
      role="status"
      className="mt-4 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground"
    >
      {label}
    </p>
  );
}

function WidgetErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="mt-4 rounded-lg border border-destructive/30 bg-card p-4">
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>
      <button
        type="button"
        className="mt-3 min-h-11 rounded-lg border px-4 font-semibold hover:bg-muted"
        onClick={onRetry}
      >
        {retryLabel}
      </button>
    </div>
  );
}

export type DashboardScope = "system" | "assignedClinics";

export function DashboardOverview({ scope }: { scope: DashboardScope }) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const [range, setRange] = useState<DashboardRange>({ period: "30d" });
  const query = useDashboard(range, true);
  const overview = query.overview.data;
  const statistics = query.appointments.data;
  const recentAppointments = query.recentAppointments.data?.items ?? [];
  const recentMedicalRecords = query.recentMedicalRecords.data?.items ?? [];
  const popularServices = query.popularServices.data?.items ?? [];

  const cards = overview
    ? [
        {
          label: t("total"),
          value: overview.cards.appointments_total,
          icon: CalendarDays,
          tone: "text-primary",
        },
        {
          label: t("pending"),
          value: overview.cards.appointments_pending,
          icon: Clock3,
          tone: statusTones.PENDING,
        },
        {
          label: t("confirmed"),
          value: overview.cards.appointments_confirmed,
          icon: CalendarCheck2,
          tone: statusTones.CONFIRMED,
        },
        {
          label: t("completed"),
          value: overview.cards.appointments_completed,
          icon: CheckCircle2,
          tone: statusTones.COMPLETED,
        },
        {
          label: t("rejected"),
          value: overview.cards.appointments_rejected,
          icon: CircleX,
          tone: statusTones.REJECTED,
        },
        {
          label: t("cancelled"),
          value: overview.cards.appointments_cancelled,
          icon: Ban,
          tone: statusTones.CANCELLED,
        },
      ]
    : [];

  const maxTotal = Math.max(
    1,
    ...(statistics?.series.map((item) => item.total) ?? [0])
  );

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t("title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {t(`description.${scope}`)}
          </p>
          <p className="mt-1 text-xs font-semibold text-muted-foreground">
            {t(`scope.${scope}`)}
          </p>
        </div>
        <DashboardRangeFilter value={range} onChange={setRange} />
      </header>

      <div className="space-y-6">
        <section
          aria-label={t("summary")}
          aria-busy={query.overview.isPending || query.overview.isFetching}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {query.overview.isPending ? (
            <WidgetLoadingState label={t("loading")} />
          ) : query.overview.isError || !overview ? (
            <WidgetErrorState
              message={t("error")}
              retryLabel={t("retry")}
              onRetry={() => void query.overview.refetch()}
            />
          ) : (
            cards.map(({ label, value, icon: Icon, tone }) => (
              <article
                key={label}
                className="flex min-h-32 items-start justify-between rounded-xl border bg-card p-5 shadow-sm"
              >
                <div>
                  <h2 className="text-sm font-medium text-muted-foreground">
                    {label}
                  </h2>
                  <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">
                    {new Intl.NumberFormat(locale).format(value)}
                  </p>
                </div>
                <Icon aria-hidden="true" className={`size-5 ${tone}`} />
              </article>
            ))
          )}
        </section>

        <section
          aria-labelledby="dashboard-trend"
          aria-busy={
            query.appointments.isPending || query.appointments.isFetching
          }
          className="rounded-xl border bg-card p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="dashboard-trend"
                className="text-lg font-bold text-foreground"
              >
                {t("trendTitle")}
              </h2>
              {statistics && !query.appointments.isError && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("range", {
                    start: shortDate(statistics.start_date, locale),
                    end: shortDate(statistics.end_date, locale),
                  })}
                </p>
              )}
            </div>
            {statistics && !query.appointments.isError && (
              <p className="text-sm font-semibold text-muted-foreground">
                {t(`groupBy.${statistics.group_by}`)}
              </p>
            )}
          </div>

          {query.appointments.isPending ? (
            <WidgetLoadingState label={t("loading")} />
          ) : query.appointments.isError || !statistics ? (
            <WidgetErrorState
              message={t("error")}
              retryLabel={t("retry")}
              onRetry={() => void query.appointments.refetch()}
            />
          ) : (
            <>
              <ul
                aria-label={t("trendAccessibleLabel")}
                className="mt-5 space-y-3"
              >
                {statistics.series.map((item) => (
                  <li
                    key={item.period_start}
                    aria-label={t("bucketSummary", {
                      date: shortDate(item.period_start, locale),
                      count: item.total,
                    })}
                    className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm"
                  >
                    <span className="text-xs text-muted-foreground">
                      {shortDate(item.period_start, locale)}
                    </span>
                    <div
                      className="flex h-5 min-w-0 overflow-hidden rounded-full bg-muted"
                      aria-hidden="true"
                    >
                      {appointmentStatuses.map((status) => {
                        const count = item.by_status[status];
                        if (!count) return null;
                        return (
                          <span
                            key={status}
                            className={statusBarColors[status]}
                            style={{ width: `${(count / maxTotal) * 100}%` }}
                            title={`${t(`statuses.${status}`)}: ${count}`}
                          />
                        );
                      })}
                    </div>
                    <span className="text-right font-semibold tabular-nums">
                      {item.total}
                    </span>
                  </li>
                ))}
              </ul>

              {statistics.total === 0 && (
                <p
                  role="status"
                  className="mt-5 rounded-lg bg-muted/60 p-4 text-sm"
                >
                  {t("empty")}
                </p>
              )}

              <ul
                aria-label={t("legend")}
                className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-xs text-muted-foreground"
              >
                {appointmentStatuses.map((status) => (
                  <li key={status} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`size-2.5 rounded-full ${statusBarColors[status]} ring-1 ring-inset ring-black/20 dark:ring-white/30`}
                    />
                    {t(`statuses.${status}`)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <div className="grid gap-4 xl:grid-cols-2">
          <section
            aria-labelledby="dashboard-recent-appointments"
            aria-busy={
              query.recentAppointments.isPending ||
              query.recentAppointments.isFetching
            }
            className="rounded-xl border bg-card p-4 shadow-sm sm:p-6"
          >
            <h2
              id="dashboard-recent-appointments"
              className="text-lg font-bold text-foreground"
            >
              {t("recentAppointments")}
            </h2>
            {query.recentAppointments.isPending ? (
              <WidgetLoadingState label={t("loading")} />
            ) : query.recentAppointments.isError ||
              !query.recentAppointments.data ? (
              <WidgetErrorState
                message={t("error")}
                retryLabel={t("retry")}
                onRetry={() => void query.recentAppointments.refetch()}
              />
            ) : recentAppointments.length === 0 ? (
              <p
                role="status"
                className="mt-4 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground"
              >
                {t("recentAppointmentsEmpty")}
              </p>
            ) : (
              <ul className="mt-4 divide-y">
                {recentAppointments.map((appointment) => (
                  <li
                    key={appointment.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {appointment.pet.name} ·{" "}
                        {appointment.service_name ?? t("serviceFallback")}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {appointment.clinic.name}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("appointmentDate", {
                          date: shortDate(appointment.appointment_date, locale),
                        })}
                      </p>
                      <time
                        dateTime={appointment.created_at}
                        className="mt-1 block text-xs text-muted-foreground"
                      >
                        {t("createdAt", {
                          date: localDateTime(appointment.created_at, locale),
                        })}
                      </time>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          statusColors[appointment.status]
                        } ${statusTones[appointment.status]}`}
                      >
                        {t(`statuses.${appointment.status}`)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="dashboard-recent-medical-records"
            aria-busy={
              query.recentMedicalRecords.isPending ||
              query.recentMedicalRecords.isFetching
            }
            className="rounded-xl border bg-card p-4 shadow-sm sm:p-6"
          >
            <h2
              id="dashboard-recent-medical-records"
              className="text-lg font-bold text-foreground"
            >
              {t("recentRecords")}
            </h2>
            {query.recentMedicalRecords.isPending ? (
              <WidgetLoadingState label={t("loading")} />
            ) : query.recentMedicalRecords.isError ||
              !query.recentMedicalRecords.data ? (
              <WidgetErrorState
                message={t("error")}
                retryLabel={t("retry")}
                onRetry={() => void query.recentMedicalRecords.refetch()}
              />
            ) : recentMedicalRecords.length === 0 ? (
              <p
                role="status"
                className="mt-4 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground"
              >
                {t("recentRecordsEmpty")}
              </p>
            ) : (
              <ul className="mt-4 divide-y">
                {recentMedicalRecords.map((record) => (
                  <li
                    key={record.id}
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {record.pet_name}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {record.clinic_name}
                      </p>
                    </div>
                    <time
                      dateTime={record.examined_at}
                      className="shrink-0 text-sm text-muted-foreground"
                    >
                      {localDateTime(record.examined_at, locale)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section
          aria-labelledby="dashboard-popular-services"
          aria-busy={
            query.popularServices.isPending || query.popularServices.isFetching
          }
          className="rounded-xl border bg-card p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="dashboard-popular-services"
                className="text-lg font-bold text-foreground"
              >
                {t("popularServices")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("popularServicesDescription")}
              </p>
            </div>
            {query.popularServices.data && !query.popularServices.isError && (
              <p className="text-sm font-semibold text-muted-foreground">
                {t("range", {
                  start: shortDate(
                    query.popularServices.data.start_date,
                    locale
                  ),
                  end: shortDate(query.popularServices.data.end_date, locale),
                })}
              </p>
            )}
          </div>
          {query.popularServices.isPending ? (
            <WidgetLoadingState label={t("loading")} />
          ) : query.popularServices.isError || !query.popularServices.data ? (
            <WidgetErrorState
              message={t("error")}
              retryLabel={t("retry")}
              onRetry={() => void query.popularServices.refetch()}
            />
          ) : popularServices.length === 0 ? (
            <p
              role="status"
              className="mt-4 rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground"
            >
              {t("popularServicesEmpty")}
            </p>
          ) : (
            <ol className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {popularServices.map((service, index) => (
                <li
                  key={`${service.clinic_id}-${
                    service.clinic_service_id ?? service.service_name
                  }`}
                  className="rounded-lg border bg-background p-4"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("rank", { rank: index + 1 })}
                  </p>
                  <p className="mt-2 font-semibold text-foreground">
                    {service.service_name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {service.clinic_name}
                  </p>
                  <p className="mt-3 text-sm font-semibold text-primary">
                    {t("serviceBookings", { count: service.appointment_count })}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
