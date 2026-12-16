import { getTranslations } from "next-intl/server";
import { ClinicServiceList } from "@/features/clinic-services/components/clinic-service-list";

type ClinicDetailsPageProps = {
  params: Promise<{ clinicId: string }>;
};

export default async function ClinicDetailsPage({
  params,
}: ClinicDetailsPageProps) {
  const [{ clinicId }, t] = await Promise.all([
    params,
    getTranslations("clinicDetails"),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">{t("title")}</p>
        <h1 className="text-2xl font-semibold">{t("servicesHeading")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("clinicId")}: <code>{clinicId}</code>
        </p>
      </header>
      <ClinicServiceList key={clinicId} clinicId={clinicId} />
    </div>
  );
}
