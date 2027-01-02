"use client";

import { useEffect, useRef, useState } from "react";
import { PawPrint, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PetAccessGuard, PetRequestError } from "./PetAccessGuard";
import { usePets } from "../hooks/use-pets";
import { PetListItem } from "./PetListItem";
import { PetListPagination } from "./PetListPagination";
import { PetListSkeleton } from "./PetListSkeleton";

const limit = 5;
const searchThreshold = 6;
const panel = "rounded-2xl border bg-card p-6 text-center sm:p-12";

export function MyPetsList({ heading }: { heading: React.ReactNode }) {
  const t = useTranslations("pets.create");
  const { bfcacheId } = useRouter();
  return (
    <PetAccessGuard view="list" fallback={<PetListSkeleton />}>
      {(id, checking) => (
        <div className="w-full min-w-0 space-y-5 p-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {heading}
            <Link
              href="/customer/pets/new"
              className={buttonVariants({
                className: "min-h-11 rounded-xl px-5 hover:bg-(--pet-hover)",
              })}
            >
              {t("title")}
            </Link>
          </div>
          <CustomerPets key={id + bfcacheId} userId={id} checking={checking} />
        </div>
      )}
    </PetAccessGuard>
  );
}

function CustomerPets({
  userId,
  checking,
}: {
  userId: string;
  checking: boolean;
}) {
  const t = useTranslations("pets");
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const query = usePets(userId, { page, limit, search: search || undefined });
  const { data, isPending, isError, error, isFetching, isPlaceholderData } =
    query;

  useEffect(() => {
    const value = input.trim();
    if (value === search) return;
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input, search]);

  function clearSearch() {
    setInput("");
    setSearch("");
    setPage(1);
    inputRef.current?.focus();
  }

  function changePage(next: number) {
    if (next === page) return;
    setPage(next);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start" });
  }

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  if (data && !isPlaceholderData && page > lastPage) {
    setPage(lastPage);
  }

  const showSearch = Boolean(
    input || search || (data && data.meta.total >= searchThreshold)
  );
  const today = new Date();

  return (
    <div className="space-y-5">
      {showSearch && (
        <div className="relative sm:ml-auto sm:max-w-xs">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground"
          />
          <Input
            ref={inputRef}
            aria-label={t("search.label")}
            placeholder={t("search.label")}
            className="rounded-xl bg-card pr-12 pl-10 text-base"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          {input && (
            <Button
              variant="ghost"
              aria-label={t("search.clear")}
              className="absolute top-0 right-0 size-11 rounded-xl"
              onClick={clearSearch}
            >
              <X aria-hidden />
            </Button>
          )}
        </div>
      )}
      <div
        ref={resultsRef}
        tabIndex={-1}
        aria-busy={isFetching}
        className="scroll-mt-6 space-y-5 rounded-2xl"
      >
        {checking || isPending || (isError && isFetching) ? (
          <PetListSkeleton />
        ) : isError ? (
          <PetRequestError
            view="list"
            error={error}
            retry={() => void query.refetch()}
          />
        ) : data.items.length === 0 ? (
          <div className={panel}>
            <PawPrint
              aria-hidden
              className="mx-auto mb-4 size-8 text-primary"
            />
            <h2 role="status" className="text-lg font-semibold">
              {t(search ? "search.empty" : "empty")}
            </h2>
            {search ? (
              <Button
                variant="outline"
                className="mt-4 min-h-11 rounded-xl"
                onClick={clearSearch}
              >
                {t("search.clear")}
              </Button>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("empty_hint")}
                </p>
                <Link
                  href="/customer/pets/new"
                  className="mt-2 inline-flex min-h-11 items-center font-medium text-primary hover:underline"
                >
                  {t("create.first")}
                </Link>
              </>
            )}
          </div>
        ) : (
          <>
            <p role="status" className="sr-only">
              {isFetching
                ? t("loading")
                : t("results", {
                    total: data.meta.total,
                    page: data.meta.page,
                  })}
            </p>
            <ul className="space-y-3">
              {data.items.map((pet) => (
                <PetListItem key={pet.id} pet={pet} today={today} />
              ))}
            </ul>
            <PetListPagination
              meta={data.meta}
              busy={isFetching}
              onChange={changePage}
            />
          </>
        )}
      </div>
    </div>
  );
}
