import { getTranslations } from "next-intl/server";
import { MyPetsList } from "@/features/pets/components/MyPetsList";

export default async function MyPetsPage() {
  const t = await getTranslations("pets");

  return (
    <section aria-labelledby="pets-title" className="space-y-6 sm:space-y-8">
      <MyPetsList
        heading={
          <div className="space-y-2">
            <h1 id="pets-title" className="text-[2rem] leading-10 font-bold text-balance">
              {t("title")}
            </h1>
            <p className="text-base leading-[25px] text-muted-foreground">{t("description")}</p>
          </div>
        }
      />
    </section>
  );
}
