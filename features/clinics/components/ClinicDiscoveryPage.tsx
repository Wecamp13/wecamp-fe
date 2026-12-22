"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Building2, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { CLINIC_LIST_PAGE_SIZE } from "../constants/clinic-list";
import { useClinics } from "../hooks/use-clinics";
import type { ClinicListParams } from "../types/clinic.types";
import { ClinicListItem } from "./ClinicListItem";
import { ClinicListPagination } from "./ClinicListPagination";
import { ClinicListSkeleton } from "./ClinicListSkeleton";

const panel = "rounded-2xl border bg-card p-6 text-center sm:p-12";

export default function ClinicDiscoveryPage() {
  const t = useTranslations("clinics");
  const [nameInput, setNameInput] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLDivElement>(null);

  const params: ClinicListParams = {
    page,
    limit: CLINIC_LIST_PAGE_SIZE,
    ...(name ? { name } : {}),
    ...(city ? { city } : {}),
  };

  const query = useClinics(params, { skipAuth: true });
  const { data, isPending, isError, isFetching, isPlaceholderData } = query;
  const filtered = Boolean(name || city);

  useEffect(() => {
    const nextName = nameInput.trim();
    const nextCity = cityInput.trim();
    if (nextName === name && nextCity === city) return;

    const timer = setTimeout(() => {
      setName(nextName);
      setCity(nextCity);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [nameInput, cityInput, name, city]);

  function applyFilters(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const nextName = nameInput.trim();
    const nextCity = cityInput.trim();
    setName(nextName);
    setCity(nextCity);
    setPage(1);
  }

  function clearFilters() {
    setNameInput("");
    setCityInput("");
    setName("");
    setCity("");
    setPage(1);
  }

  function changePage(next: number) {
    if (next === page) return;
    setPage(next);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView?.({ block: "start" });
  }

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  if (data && !isPlaceholderData && page > lastPage) {
    setPage(lastPage);
  }

  return (
    <section
      aria-labelledby="clinics-title"
      className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="space-y-3">
        <h1
          id="clinics-title"
          className="text-[2rem] leading-10 font-bold text-balance"
        >
          {t("title")}
        </h1>
        <p className="max-w-2xl text-base leading-[25px] text-muted-foreground text-pretty">
          {t("description")}
        </p>
      </div>

      <form
        role="search"
        className="mt-8 grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
        onSubmit={applyFilters}
      >
        <div className="space-y-2">
          <Label htmlFor="clinic-name-search">{t("search.name")}</Label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground"
            />
            <Input
              id="clinic-name-search"
              type="search"
              value={nameInput}
              placeholder={t("search.namePlaceholder")}
              className="rounded-xl bg-card pl-10 text-base"
              onChange={(event) => setNameInput(event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="clinic-city-search">{t("search.city")}</Label>
          <Input
            id="clinic-city-search"
            type="search"
            value={cityInput}
            placeholder={t("search.cityPlaceholder")}
            className="rounded-xl bg-card text-base"
            onChange={(event) => setCityInput(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit" className="min-h-11 rounded-xl px-5">
            {t("search.submit")}
          </Button>
          {(nameInput || cityInput || filtered) && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-xl px-5"
              onClick={clearFilters}
            >
              {t("search.clear")}
            </Button>
          )}
        </div>
      </form>

      <div
        ref={resultsRef}
        tabIndex={-1}
        aria-busy={isFetching}
        className="mt-8 scroll-mt-6 space-y-5 rounded-2xl"
      >
        {isPending || (isError && isFetching) ? (
          <ClinicListSkeleton />
        ) : isError ? (
          <div className={panel}>
            <p role="alert">{t("loadError")}</p>
            <Button
              className="mt-4 min-h-11 rounded-xl hover:bg-(--pet-hover)"
              onClick={() => void query.refetch()}
            >
              {t("retry")}
            </Button>
          </div>
        ) : data.items.length === 0 ? (
          <div className={panel} role="status">
            <Building2
              aria-hidden
              className="mx-auto mb-4 size-8 text-primary"
            />
            <h2 className="text-lg font-semibold text-balance">
              {t(filtered ? "emptyFiltered" : "empty")}
            </h2>
            <p className="mt-2 text-sm leading-[21px] text-muted-foreground">
              {t(filtered ? "emptyFilteredHint" : "emptyHint")}
            </p>
            {filtered && (
              <Button
                variant="outline"
                className="mt-4 min-h-11 rounded-xl"
                onClick={clearFilters}
              >
                {t("search.clear")}
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-xl leading-8 font-semibold">
                {t("listHeading")}
              </h2>
              <p
                role="status"
                className="text-sm leading-[21px] text-muted-foreground"
              >
                {isFetching
                  ? t("fetching")
                  : t("results", { count: data.meta.total })}
              </p>
            </div>
            <ul className="divide-y rounded-2xl border bg-card text-card-foreground">
              {data.items.map((clinic) => (
                <ClinicListItem key={clinic.id} clinic={clinic} />
              ))}
            </ul>
            <ClinicListPagination
              meta={data.meta}
              busy={isFetching}
              onChange={changePage}
            />
          </>
        )}
      </div>
    </section>
  );
}
