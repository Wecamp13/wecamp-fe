import { getTranslations } from "next-intl/server";

export default async function Loading() {
  const t = await getTranslations("pets.admin");
  return <p role="status" className="p-6 text-center">{t("loading")}</p>;
}
