"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { DataTable } from "@/components/table/DataTable";
import { useAdminDeletePet } from "../../hooks/use-admin-delete-pet";
import type { AdminPet } from "../../types/pet.types";
import { DeletePetDialog } from "../DeletePetDialog";
import { useAdminPetListState } from "../../hooks/use-admin-pet-list-state";
import { useAdminPets } from "../../hooks/use-admin-pets";
import { adminPetFilterSchema, defaultFilters, type PetFilters } from "../../schemas/admin-pet-filter.schema";
import { AdminPetAccessGuard, AdminPetError } from "./AdminPetAccessGuard";
import { AdminPetFilters } from "./AdminPetFilters";
import { usePetColumns } from "./columns";

export function AdminPetListPage() {
  return (
    <AdminPetAccessGuard>
      {(id, checking) => <PetList key={id} userId={id} checking={checking} />}
    </AdminPetAccessGuard>
  );
}

function PetList({ userId, checking }: { userId: string; checking: boolean }) {
  const t = useTranslations("pets.admin");
  const list = useAdminPetListState(userId);
  const [selected, setSelected] = useState<AdminPet | null>(null);
  const deletion = useAdminDeletePet(userId);
  const heading = useRef<HTMLHeadingElement>(null);
  const deleteTrigger = useRef<HTMLButtonElement | null>(null);
  const { filters, owner, ownerId, page, limit, setPage } = list;
  const form = useForm<PetFilters>({
    resolver: zodResolver(adminPetFilterSchema),
    defaultValues: filters,
  });
  const { search, species, other, gender, sort_by, sort_order } = filters;
  const { reset } = form;
  useEffect(() => {
    reset({ search, species, other, gender, sort_by, sort_order });
  }, [reset, search, species, other, gender, sort_by, sort_order]);
  const filtered = Boolean(search || species || gender || ownerId);
  const query = useAdminPets(userId, {
    page, limit, sort_by, sort_order,
    ...(search && { search }),
    ...(species && { species: species === "Other" && other ? other : species }),
    ...(gender && { gender }),
    ...(ownerId && { owner_user_id: ownerId }),
  }, checking);

  const { data, isPlaceholderData, isFetching, isError } = query;
  const columns = usePetColumns(
    (selected) => list.apply({ ...filters, search: "" }, selected),
    list.suffix,
    isPlaceholderData || checking || (deletion.isSuccess && isFetching) ? undefined : (pet, button) => {
      deletion.reset();
      deleteTrigger.current = button;
      setSelected(pet);
    },
  );
  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(data && !isError && !isPlaceholderData && !isFetching && page > lastPage);
  useEffect(() => {
    if (outOfRange) setPage(lastPage, true);
  }, [outOfRange, lastPage, setPage]);

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <header>
        <h1 ref={heading} tabIndex={-1} className="text-xl font-bold text-[#853653] sm:text-2xl dark:text-[#F7E6EB]">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </header>
      <DeletePetDialog name={selected?.name ?? ""} deletion={deletion} admin={{
        target: selected && { id: selected.id, ownerName: selected.owner?.full_name },
        close: () => setSelected(null),
        onDeleted: () => {
          deleteTrigger.current = null;
        },
        returnFocus: () => deleteTrigger.current?.isConnected ? deleteTrigger.current : heading.current,
      }} />
      <AdminPetFilters
        form={form}
        owner={owner}
        apply={(values) => list.apply(values, owner)}
        clear={() => { reset(defaultFilters); list.apply(defaultFilters); }}
        removeOwner={() => list.apply(filters)}
      />
      {list.missingSearch && <p role="status" className="text-sm text-muted-foreground">{t("searchUnavailable")}</p>}
      {checking || outOfRange || (!data && !isError) ? (
        <p role="status" className="p-8 text-center">{t("loading")}</p>
      ) : isError ? (
        <AdminPetError error={query.error} retry={() => void query.refetch()} />
      ) : data && !data.items.length ? (
        <p role="status" className="rounded-lg border bg-card p-8 text-center">
          {t(filtered ? "none" : "empty")}
        </p>
      ) : data && (
        <section aria-busy={isFetching} className="min-w-0 space-y-3">
          <p role="status" className="text-sm font-semibold">
            {isFetching ? t("loading") : t("total", { count: data.meta.total })}
          </p>
          <div className="overflow-x-auto">
            <DataTable
              columns={columns}
              data={data.items}
              page={page}
              limit={limit}
              total={data.meta.total}
              loading={isPlaceholderData}
              onPageChange={setPage}
              onLimitChange={list.setLimit}
              allowAdd={false}
              allowDelete={false}
            />
          </div>
        </section>
      )}
    </div>
  );
}
