import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PetDetails } from "@/features/pets/components/PetDetails";

export default async function PetDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, t] = await Promise.all([params, getTranslations("pets.details")]);

  return (
    <div className="space-y-6 sm:space-y-8">
      <Link
        href="/customer/pets"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>
      <PetDetails petId={id} />
    </div>
  );
}
