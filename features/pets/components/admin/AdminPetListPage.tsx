"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { DataTable } from "@/components/table/DataTable";
import { useAdminPets } from "../../hooks/use-admin-pets";
import { adminPetFilterSchema, defaultFilters, type PetFilters } from "../../schemas/admin-pet-filter.schema";
import { AdminPetAccessGuard, AdminPetError } from "./AdminPetAccessGuard";
import { AdminPetFilters } from "./AdminPetFilters";
import { usePetColumns, type Owner } from "./columns";

export function AdminPetListPage() {
  return (
    <AdminPetAccessGuard>
      {(id, checking) => <PetList key={id} userId={id} checking={checking} />}
    </AdminPetAccessGuard>
  );
}

function PetList({ userId, checking }: { userId: string; checking: boolean }) {
  const t = useTranslations("pets.admin");
  const form = useForm<PetFilters>({
    resolver: zodResolver(adminPetFilterSchema),
    defaultValues: defaultFilters,
  });
  const [filters, setFilters] = useState(defaultFilters);
  const [owner, setOwner] = useState<Owner>();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const { search, species, other, gender, sort_by, sort_order } = filters;
  const filtered = Boolean(search || species || gender || owner);
  const query = useAdminPets(userId, {
    page, limit, sort_by, sort_order,
    ...(search && { search }),
    ...(species && { species: species === "Other" && other ? other : species }),
    ...(gender && { gender }),
    ...(owner && { owner_user_id: owner.id }),
  }, checking);

  function apply(values: PetFilters) {
    setFilters(values);
    setPage(1);
  }

  function reset(values: PetFilters, selected?: Owner) {
    form.reset(values);
    setOwner(selected);
    apply(values);
  }

  const columns = usePetColumns((selected) => reset({ ...filters, search: "" }, selected));
  const { data, isPlaceholderData, isFetching, isError } = query;
  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  if (data && !isError && !isPlaceholderData && !isFetching && page > lastPage) {
    setPage(lastPage);
  }

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <header>
        <h1 className="text-xl font-bold text-[#853653] sm:text-2xl dark:text-[#F7E6EB]">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </header>
      <AdminPetFilters
        form={form}
        owner={owner}
        apply={apply}
        clear={() => reset(defaultFilters)}
        removeOwner={() => reset(filters)}
      />
      {checking || !data && !isError ? (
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
              onLimitChange={(size) => { setLimit(size); setPage(1); }}
              allowAdd={false}
              allowDelete={false}
            />
          </div>
        </section>
      )}
    </div>
  );
}
