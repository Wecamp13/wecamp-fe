import { RotateCcw, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PetFilters } from "../../schemas/admin-pet-filter.schema";
import { genders, species } from "../../schemas/create-pet.schema";
import type { Owner } from "./columns";

const control = "h-11 w-full rounded-lg border border-[#8F7D88]/50 bg-background px-3 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[#853653] dark:border-white/20";
const label = "grid min-w-0 gap-1.5 text-sm font-medium";

export function AdminPetFilters({ form, owner, apply, clear, removeOwner }: {
  form: UseFormReturn<PetFilters>;
  owner?: Owner;
  apply: (values: PetFilters) => void;
  clear: () => void;
  removeOwner: () => void;
}) {
  const t = useTranslations("pets");
  const { register, control: formControl, handleSubmit } = form;
  const other = useWatch({ control: formControl, name: "species" }) === "Other";
  return (
    <form
      role="search"
      onSubmit={handleSubmit(apply)}
      className="space-y-4 rounded-lg border border-[#8F7D88]/30 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c1f26]"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className={label}>
          {t("details.fields.species")}
          <select className={control} {...register("species")}>
            <option value="">{t("admin.all")}</option>
            {species.map((value) => (
              <option key={value} value={value}>
                {value === "Other" ? t("create.Other") : t(`species.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t("details.fields.gender")}
          <select className={control} {...register("gender")}>
            <option value="">{t("admin.all")}</option>
            {genders.map((value) => (
              <option key={value} value={value}>{t(`details.gender.${value}`)}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t("admin.sort")}
          <select className={control} {...register("sort_by")}>
            <option value="created_at">{t("admin.created")}</option>
            <option value="name">{t("details.fields.name")}</option>
            <option value="date_of_birth">{t("details.fields.birth")}</option>
          </select>
        </label>
        <label className={label}>
          {t("admin.order")}
          <select className={control} {...register("sort_order")}>
            <option value="DESC">{t("admin.desc")}</option>
            <option value="ASC">{t("admin.asc")}</option>
          </select>
        </label>
      </div>
      {other && (
        <label className={label}>
          {t("admin.otherSpecies")}
          <Input className={control} {...register("other")} />
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          aria-label={t("admin.hint")}
          placeholder={t("admin.hint")}
          className="h-11 min-w-0 flex-auto basis-72 border-[#8F7D88]/50"
          {...register("search")}
        />
        <Button type="submit" className="h-11 bg-[#853653] text-white hover:bg-[#702d46]">
          <Search aria-hidden />{t("admin.search")}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={clear}>
          <RotateCcw aria-hidden />{t("admin.clear")}
        </Button>
      </div>
      {owner && (
        <Button type="button" variant="secondary" className="h-auto min-h-11 max-w-full whitespace-normal" onClick={removeOwner}>
          <span className="wrap-anywhere">{t("admin.owner")}{owner.full_name && " · " + owner.full_name}</span>
          <X aria-hidden /><span className="sr-only">{t("admin.removeOwner")}</span>
        </Button>
      )}
    </form>
  );
}
