import { getTranslations } from "next-intl/server";
import { CreateClinicServiceForm } from "@/features/clinic-services/components/create-clinic-service-form";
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
    <div className="-mx-4 -my-4 min-h-full bg-[#FBF8F5] px-4 py-8 text-[#291F2B] md:-mx-6 md:-my-6 md:px-8 md:py-12">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold leading-10 text-[#291F2B] md:text-[32px]">
              {t("servicesHeading")}
            </h1>
            <p className="text-base leading-[25px] text-[#665B66]">
              {t("title")} · {t("clinicId")}:{" "}
              <code className="break-all font-mono text-sm text-[#853653]">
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
