"use client";

import { PawPrint } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/errors";
import { usePets } from "../hooks/use-pets";

const gridClass = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";
const placeholders = ["first", "second", "third"];

export function MyPetsList() {
  const t = useTranslations("pets");
  const { data, error, isPending, isFetching, refetch } = usePets();

  if (isPending) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">{t("loading")}</span>
        <div aria-hidden="true" className={gridClass}>
          {placeholders.map((key) => (
            <Skeleton key={key} className="h-32 rounded-2xl motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    const status = error instanceof ApiError ? error.statusCode : undefined;
    const message = status === 401 ? "sign_in_required" : status === 403 ? "forbidden" : "load_error";

    return (
      <Card className="rounded-2xl">
        <CardContent className="space-y-4">
          <p role="alert">{t(message)}</p>
          {message === "load_error" && (
            <Button
              type="button"
              className="min-h-11 not-dark:hover:bg-[#702844]"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              {t(isFetching ? "loading" : "retry")}
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!data?.length) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <PawPrint aria-hidden="true" className="size-6 text-muted-foreground" />
          <p role="status" className="text-base">{t("empty")}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul className={gridClass}>
      {data.map((pet) => (
        <li key={pet.id} className="min-w-0">
          <Card className="h-full rounded-2xl">
            <CardContent className="flex items-start gap-4">
              <Avatar size="lg" className="size-16">
                {pet.avatar_url && <AvatarImage src={pet.avatar_url} alt="" />}
                <AvatarFallback>
                  <PawPrint aria-hidden="true" className="size-6" />
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 space-y-1 break-words">
                <h2 className="text-lg leading-[1.625rem] font-semibold">{pet.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {pet.breed ? t("species_and_breed", { species: pet.species, breed: pet.breed }) : pet.species}
                </p>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
