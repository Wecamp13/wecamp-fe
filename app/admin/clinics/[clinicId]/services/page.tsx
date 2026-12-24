import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import BreadCrumb from "@/components/BreadCrumb";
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
  const [{ clinicId }, t] = await Promise.all([
    params,
    getTranslations("clinicDetails"),
  ]);

  return (
    <div className="customer-shell -mx-4 -my-4 min-h-full bg-background px-4 py-8 text-foreground md:-mx-6 md:-my-6 md:px-8 md:py-12">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
        <BreadCrumb items={[{ text: "clinic_services" }]} />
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
        <ClinicServiceList key={clinicId} clinicId={clinicId} />
      </div>
    </div>
  );
}

function ClinicServicesFallback() {
  return (
    <div
      role="status"
      aria-label="Loading clinic services"
      aria-busy="true"
      className="customer-shell -mx-4 -my-4 min-h-full bg-background px-4 py-8 text-foreground md:-mx-6 md:-my-6 md:px-8 md:py-12"
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-6 border-b border-border px-6 py-5 last:border-b-0"
            >
              <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-5 w-24 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
