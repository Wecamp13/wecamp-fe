import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import NotFoundPage from "@/features/not-found/components/NotFoundPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");

  return {
    title: t("notFoundTitle"),
    description: t("notFoundDescription"),
  };
}

export default function NotFound() {
  return <NotFoundPage />;
}
