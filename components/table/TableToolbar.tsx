"use client";

import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface Props {
  selectedCount: number;
  uri: string;
  allowAdd: boolean;
  allowDelete: boolean;
  onDelete: () => void;
}

export function TableToolbar({
  selectedCount,
  uri,
  allowAdd,
  allowDelete,
  onDelete,
}: Props) {
  const t = useTranslations("index");

  return (
    <div className="flex items-center justify-between mb-4">
      <div className="space-x-2">
        {allowAdd && (
          <Link href={`${uri}/create`}>
            <Button variant="addBtn" className="w-40">
              {t("add")}
            </Button>
          </Link>
        )}
        {allowDelete && ( // guard
          <Button
            className="cursor-pointer"
            variant="deleteBtn"
            disabled={selectedCount === 0}
            onClick={onDelete}
          >
            {t("bulk_delete")} ({selectedCount})
          </Button>
        )}
      </div>
      <div className="text-sm text-muted-foreground">
        {selectedCount > 0 && `${selectedCount} ${t("selected")}`}{" "}
      </div>
    </div>
  );
}
