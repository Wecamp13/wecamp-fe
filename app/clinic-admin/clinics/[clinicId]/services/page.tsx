import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { ClinicAdminClinicAssignmentGate } from "@/features/clinics/components/clinic-admin/ClinicAdminClinicAssignmentGate";
import { CreateClinicServiceForm } from "@/features/clinic-services/components/CreateClinicServiceForm";
import { ClinicServiceList } from "@/features/clinic-services/components/ClinicServiceList";

type ClinicServicesPageProps = {
  params: Promise<{ clinicId: string }>;
};

export default function Page({ params }: ClinicServicesPageProps) {
  return (
    <Suspense fallback={<ClinicServicesFallback />}>
      <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
        <ClinicServicesContent params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}

async function ClinicServicesContent({ params }: ClinicServicesPageProps) {
  const [{ clinicId }, t, backT] = await Promise.all([
    params,
    getTranslations("clinicDetails"),
    getTranslations("clinics.clinicAdmin.edit"),
  ]);

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <Link
        href="/clinic-admin/clinics"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {backT("back")}
      </Link>

      <ClinicAdminClinicAssignmentGate clinicId={clinicId}>
        <div className="space-y-5">
          <header className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex flex-col gap-2">
              <h1 className="text-xl font-bold text-primary sm:text-2xl">
                {t("servicesHeading")}
              </h1>
              <p className="text-sm leading-6 text-muted-foreground">
                {t("title")} · {t("clinicId")}:{" "}
                <code className="break-all font-mono text-xs text-primary">
                  {clinicId}
                </code>
              </p>
            </div>
            <CreateClinicServiceForm clinicId={clinicId} />
          </header>

          <ClinicServiceList
            key={clinicId}
            clinicId={clinicId}
            routeBase="/clinic-admin/clinics"
          />
        </div>
      </ClinicAdminClinicAssignmentGate>
    </div>
  );
}

async function ClinicServicesFallback() {
  const t = await getTranslations("clinicServices");

  return (
    <div
      role="status"
      aria-label={t("loading")}
      aria-busy="true"
      className="w-full min-w-0 space-y-5 p-3"
    >
      <div className="h-5 w-44 animate-pulse rounded bg-muted" />
      <div className="h-8 w-48 animate-pulse rounded bg-muted" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-56 animate-pulse rounded-xl border border-border bg-card"
          />
        ))}
      </div>
    </div>
  );
}
