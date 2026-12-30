"use client";

import { useTranslations } from "next-intl";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SortOption = {
  value: string;
  sortBy: string;
  sortOrder: string;
  label: string;
};

interface ClinicPublicSortProps {
  sortBy: string;
  sortOrder: string;
  onChange: (next: { sortBy: string; sortOrder: string }) => void;
}

const SORT_OPTIONS: readonly SortOption[] = [
  {
    value: "newest",
    sortBy: "created_at",
    sortOrder: "DESC",
    label: "newest",
  },
  {
    value: "oldest",
    sortBy: "created_at",
    sortOrder: "ASC",
    label: "oldest",
  },
  {
    value: "name-asc",
    sortBy: "name",
    sortOrder: "ASC",
    label: "nameAsc",
  },
  {
    value: "name-desc",
    sortBy: "name",
    sortOrder: "DESC",
    label: "nameDesc",
  },
];

export function ClinicPublicSort({
  sortBy,
  sortOrder,
  onChange,
}: ClinicPublicSortProps) {
  const t = useTranslations("clinics.public");

  const active =
    SORT_OPTIONS.find(
      (option) => option.sortBy === sortBy && option.sortOrder === sortOrder
    ) ?? SORT_OPTIONS[0];

  return (
    <div className="flex shrink-0 items-center gap-3">
      <span className="whitespace-nowrap text-sm font-medium text-foreground">
        {t("sort.label")}:
      </span>

      <Select
        value={active.value}
        onValueChange={(value) => {
          const next = SORT_OPTIONS.find((option) => option.value === value);

          if (next) {
            onChange({
              sortBy: next.sortBy,
              sortOrder: next.sortOrder,
            });
          }
        }}
      >
        <SelectTrigger className="h-12 w-[220px] sm:w-[260px] px-4">
          <SelectValue>{t(`sort.${active.label}`)}</SelectValue>
        </SelectTrigger>

        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {t(`sort.${option.label}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
