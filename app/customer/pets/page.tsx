import { getTranslations } from "next-intl/server";
import { MyPetsList } from "@/features/pets/components/MyPetsList";

export default async function MyPetsPage() {
  const t = await getTranslations("pets");

  return (
    <section aria-labelledby="pets-title" className="space-y-6">
      <h1 id="pets-title" className="text-[2rem] leading-10 font-semibold">
        {t("title")}
      </h1>
      <MyPetsList />
    </section>
  );
}
