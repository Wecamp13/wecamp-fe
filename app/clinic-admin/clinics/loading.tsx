import { getTranslations } from "next-intl/server";

export default async function Loading() {
  const t = await getTranslations("clinics.clinicAdmin.list");
  return <p role="status" className="p-6 text-center">{t("loading")}</p>;
}
