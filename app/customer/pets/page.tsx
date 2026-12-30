import { getTranslations } from "next-intl/server";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { MyPetsList } from "@/features/pets/components/MyPetsList";

export default async function MyPetsPage() {
  const t = await getTranslations("pets");

  return (
    <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
      <section aria-labelledby="pets-title" className="space-y-6 sm:space-y-8">
        <MyPetsList
          heading={
            <div>
              <h1
                id="pets-title"
                className="text-xl font-bold text-primary sm:text-2xl"
              >
                {t("title")}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("description")}
              </p>
            </div>
          }
        />
      </section>
    </ServerPageGuard>
  );
}
