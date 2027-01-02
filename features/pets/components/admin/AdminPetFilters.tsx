"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { defaultFilters, type PetFilters } from "../../schemas/admin-pet-filter.schema";
import { genders, species } from "../../schemas/create-pet.schema";
import type { Owner } from "./columns";

const control =
  "h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border";

const label = "grid min-w-0 gap-1.5 text-sm font-medium";

export function AdminPetFilters({
  form,
  owner,
  apply,
  clear,
  removeOwner,
}: {
  form: UseFormReturn<PetFilters>;
  owner?: Owner;
  apply: (values: PetFilters) => void;
  clear: () => void;
  removeOwner: () => void;
}) {
  const t = useTranslations("pets");

  const {
    register,
    control: formControl,
    handleSubmit,
    setValue,
    formState: { isDirty, defaultValues: applied },
  } = form;

  const speciesValue = useWatch({
    control: formControl,
    name: "species",
  });

  const genderValue = useWatch({
    control: formControl,
    name: "gender",
  });

  const sortByValue = useWatch({
    control: formControl,
    name: "sort_by",
  });

  const sortOrderValue = useWatch({
    control: formControl,
    name: "sort_order",
  });

  const other = speciesValue === "Other";
  const hasAppliedFilters = Boolean(
    owner || applied?.search || applied?.species || applied?.gender ||
    applied?.sort_by !== defaultFilters.sort_by || applied?.sort_order !== defaultFilters.sort_order
  );

  return (
    <form
      role="search"
      onSubmit={handleSubmit(apply)}
      className="space-y-4 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Species */}
        <label className={label}>
          {t("details.fields.species")}

          <Select
            value={speciesValue || ""}
            onValueChange={(value) =>
              setValue("species", value as PetFilters["species"], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger className={control}>
              <SelectValue placeholder={t("admin.all")}>
                {speciesValue
                  ? speciesValue === "Other"
                    ? t("create.Other")
                    : t(`species.${speciesValue}`)
                  : t("admin.all")}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="">{t("admin.all")}</SelectItem>

              {species.map((value) => (
                <SelectItem key={value} value={value}>
                  {value === "Other"
                    ? t("create.Other")
                    : t(`species.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        {/* Gender */}
        <label className={label}>
          {t("details.fields.gender")}

          <Select
            value={genderValue || ""}
            onValueChange={(value) =>
              setValue("gender", value as PetFilters["gender"], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger className={control}>
              <SelectValue placeholder={t("admin.all")}>
                {genderValue
                  ? t(`details.gender.${genderValue}`)
                  : t("admin.all")}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="">{t("admin.all")}</SelectItem>

              {genders.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`details.gender.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        {/* Sort by */}
        <label className={label}>
          {t("admin.sort")}

          <Select
            value={sortByValue || "created_at"}
            onValueChange={(value) =>
              setValue("sort_by", value as PetFilters["sort_by"], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger className={control}>
              <SelectValue>
                {sortByValue === "name"
                  ? t("details.fields.name")
                  : sortByValue === "date_of_birth"
                  ? t("details.fields.birth")
                  : t("admin.created")}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="created_at">{t("admin.created")}</SelectItem>

              <SelectItem value="name">{t("details.fields.name")}</SelectItem>

              <SelectItem value="date_of_birth">
                {t("details.fields.birth")}
              </SelectItem>
            </SelectContent>
          </Select>
        </label>

        {/* Sort order */}
        <label className={label}>
          {t("admin.order")}

          <Select
            value={sortOrderValue || "DESC"}
            onValueChange={(value) =>
              setValue("sort_order", value as PetFilters["sort_order"], {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger className={control}>
              <SelectValue>
                {sortOrderValue === "ASC" ? t("admin.asc") : t("admin.desc")}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="DESC">{t("admin.desc")}</SelectItem>

              <SelectItem value="ASC">{t("admin.asc")}</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>

      {/* Other species */}
      {other && (
        <label className={label}>
          {t("admin.otherSpecies")}

          <Input className={control} {...register("other")} />
        </label>
      )}

      {/* Search and actions */}
      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          aria-label={t("admin.hint")}
          placeholder={t("admin.hint")}
          className="h-11 min-w-0 flex-auto basis-72 border-border/50"
          {...register("search")}
        />

        <Button
          type="submit"
          className="h-11 rounded-md bg-primary px-5 text-primary-foreground"
        >
          <Search className="mr-2 h-4 w-4" />
          {t("admin.search")}
        </Button>

        {/* Clear */}
        <Button
          type="button"
          variant="outline"
          onClick={clear}
          disabled={!isDirty && !hasAppliedFilters}
          className="h-11 rounded-md border-border/60 px-4 text-primary hover:bg-secondary hover:text-primary disabled:opacity-40 dark:border-border dark:text-secondary-foreground dark:hover:bg-primary/20"
        >
          <X className="mr-2 h-4 w-4" />
          {t("admin.clear")}
        </Button>
      </div>

      {/* Selected owner */}
      {owner && (
        <Button
          type="button"
          variant="secondary"
          className="h-auto min-h-11 max-w-full whitespace-normal"
          onClick={removeOwner}
        >
          <span className="wrap-anywhere">
            {t("admin.owner")}
            {owner.full_name && " · " + owner.full_name}
          </span>

          <X aria-hidden />

          <span className="sr-only">{t("admin.removeOwner")}</span>
        </Button>
      )}
    </form>
  );
}
