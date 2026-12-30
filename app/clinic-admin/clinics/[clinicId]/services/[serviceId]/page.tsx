import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { ClinicAdminClinicAssignmentGate } from "@/features/clinics/components/clinic-admin/ClinicAdminClinicAssignmentGate";
import { ClinicServiceDetail } from "@/features/clinic-services/components/ClinicServiceDetail";

type ClinicServiceDetailsPageProps = {
  params: Promise<{ clinicId: string; serviceId: string }>;
};

export const instant = false;

export default async function ClinicServiceDetailsPage({
  params,
}: ClinicServiceDetailsPageProps) {
  const [{ clinicId, serviceId }, t] = await Promise.all([
    params,
    getTranslations("clinicServices"),
  ]);

  return (
    <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
      <div className="customer-shell -mx-4 -my-4 min-h-full bg-background px-4 py-8 text-foreground md:-mx-6 md:-my-6 md:px-8 md:py-12">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
          <Link
            href={`/clinic-admin/clinics/${encodeURIComponent(clinicId)}/services`}
            className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t("backToServices")}
          </Link>
          <header className="space-y-2">
            <p className="text-sm text-muted-foreground">{t("detailEyebrow")}</p>
            <h1 className="text-2xl font-bold leading-10 text-foreground md:text-[32px]">
              {t("detailTitle")}
            </h1>
          </header>
          <ClinicAdminClinicAssignmentGate clinicId={clinicId}>
            <ClinicServiceDetail
              clinicId={clinicId}
              serviceId={serviceId}
              routeBase="/clinic-admin/clinics"
            />
          </ClinicAdminClinicAssignmentGate>
        </div>
      </div>
    </ServerPageGuard>
  );
}
