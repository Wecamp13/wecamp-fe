"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslations } from "next-intl";

type SortOption = {
  value: string;
  label: string;
  order: string;
};

interface ClinicPublicSortProps {
  sortBy: string;
  sortOrder: string;
  onChange: (next: { sortBy: string; sortOrder: string }) => void;
}

const SORT_OPTIONS: readonly SortOption[] = [
  { value: "created_at", label: "newest", order: "DESC" },
  { value: "created_at", label: "oldest", order: "ASC" },
  { value: "name", label: "nameAsc", order: "ASC" },
  { value: "name", label: "nameDesc", order: "DESC" },
];

export function ClinicPublicSort({
  sortBy,
  sortOrder,
  onChange,
}: ClinicPublicSortProps) {
  const t = useTranslations("clinics.public");

  const active = SORT_OPTIONS.find(
    (option) => option.value === sortBy && option.order === sortOrder,
  ) ?? SORT_OPTIONS[0];

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-muted-foreground">
        {t("sort.label")}
      </span>
      <Select
        value={active.value}
        onValueChange={(value) => {
          const next = SORT_OPTIONS.find((option) => option.value === value);
          if (next) {
            onChange({ sortBy: next.value, sortOrder: next.order });
          }
        }}
      >
        <SelectTrigger className="w-[160px]">
          <SelectValue>{t(`sort.${active.label}`)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={`${option.value}-${option.order}`} value={option.value}>
              {t(`sort.${option.label}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
