import { useTranslations } from "next-intl";
import type { AdminPetProfile } from "../../schemas/pet.schema";

const card = "min-w-0 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card sm:p-5";

export function InfoGroup({ title, rows }: { title: string; rows: [string, string | null][] }) {
  const t = useTranslations("pets.details");
  return (
    <section className={card}>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <dl className="divide-y">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-3">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-right text-sm font-medium">{value?.trim() || t("not_provided")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function AdminPetOwnerInfo({ owner }: { owner: NonNullable<AdminPetProfile["owner"]> }) {
  const t = useTranslations("pets.admin");
  return (
    <InfoGroup title={t("ownerInfo")} rows={[
      [t("ownerName"), owner.full_name],
      [t("ownerEmail"), owner.email],
      [t("ownerPhone"), owner.phone],
    ]} />
  );
}
