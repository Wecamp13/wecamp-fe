import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CreateClinicServiceForm } from "@/features/clinic-services/components/CreateClinicServiceForm";
import { ClinicServiceList } from "@/features/clinic-services/components/ClinicServiceList";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";

type ClinicDetailsPageProps = {
  params: Promise<{ clinicId: string }>;
};

export default async function ClinicDetailsPage({
  params,
}: ClinicDetailsPageProps) {
  return (
    <Suspense fallback={<ClinicServicesFallback />}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <ClinicDetailsContent params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}

async function ClinicDetailsContent({ params }: ClinicDetailsPageProps) {
  const [{ clinicId }, t, backT] = await Promise.all([
    params,
    getTranslations("clinicDetails"),
    getTranslations("clinics.admin.edit"),
  ]);

  return (
    <div className="customer-shell -mx-4 -my-4 min-h-full bg-background px-4 py-8 text-foreground md:-mx-6 md:-my-6 md:px-8 md:py-12">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
        <div className="flex flex-col gap-4">
          <Link
            href="/admin/clinics"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backT("back")}
          </Link>

          <header className="flex flex-wrap items-end justify-between gap-5">
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold leading-10 text-foreground md:text-[32px]">
                {t("servicesHeading")}
              </h1>
              <p className="text-base leading-[25px] text-muted-foreground">
                {t("title")} · {t("clinicId")}:{" "}
                <code className="break-all font-mono text-sm text-primary">
                  {clinicId}
                </code>
              </p>
            </div>
            <CreateClinicServiceForm clinicId={clinicId} />
          </header>
        </div>
        <ClinicServiceList
          key={clinicId}
          clinicId={clinicId}
          routeBase="/admin/clinics"
        />
      </div>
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
      className="customer-shell -mx-4 -my-4 min-h-full bg-background px-4 py-8 text-foreground md:-mx-6 md:-my-6 md:px-8 md:py-12"
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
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
    </div>
  );
}
