import { Syringe } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect } from "react";
import { ZodError } from "zod";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateVaccinationDialog } from "@/features/vaccinations/components/CreateVaccinationDialog";
import { vaccinationHref } from "@/features/vaccinations/hooks/use-vaccination-list-state";
import { defaults } from "@/features/vaccinations/schemas/vaccination-filter.schema";
import { ApiError } from "@/lib/errors";
import { usePetSummary } from "../hooks/use-pet-summary";
import { usePetVaccinationHistory } from "../hooks/use-pet-vaccination-history";
import type { PetDetails, VaccinationHistory } from "../types/pet.types";
import { PetListPagination } from "./PetListPagination";

interface Props {
  userId: string;
  pet: PetDetails;
  checking: boolean;
  creating: boolean;
  onCreatingChange: (creating: boolean) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: number;
  onPageChange: (page: number) => void;
}

function VaccinationRow({ item, pet }: { item: VaccinationHistory["items"][number]; pet: PetDetails }) {
  const vaccination = useTranslations("vaccinations.details");
  const t = useTranslations("pets.vaccinationHistory");
  const details = useTranslations("pets.details");
  const format = useFormatter();
  const missing = details("not_provided");
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  const clinic = item.recorded_by_clinic?.name;
  const source = clinic ? `${t(item.source)} · ${clinic}` : t(item.source);

  return (
    <li className="space-y-3 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">{item.vaccine_name}</h3>
        <time dateTime={item.administered_at} className="font-medium">
          <span className="sr-only">{t("administered")} </span>
          {date(item.administered_at)}
        </time>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">{t("location")}</dt>
          <dd>{item.administering_clinic_name?.trim() || missing}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("source")}</dt>
          <dd>{source}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("next")}</dt>
          <dd>{item.next_due_at ? <time dateTime={item.next_due_at}>{date(item.next_due_at)}</time> : missing}</dd>
        </div>
      </dl>
      <Link
        href={vaccinationHref("customer", { ...defaults, pet_id: pet.id }, item.id)}
        prefetch={false}
        className="inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring dark:text-secondary-foreground"
        aria-label={vaccination("open", {
          vaccine: item.vaccine_name,
          pet: pet.name,
          date: date(item.administered_at),
        })}
      >
        {vaccination("view")}
      </Link>
    </li>
  );
}

export function PetVaccinationHistory({
  userId, pet, checking, creating, onCreatingChange, open, onOpenChange, page, onPageChange,
}: Props) {
  const t = useTranslations("pets.vaccinationHistory");
  const pets = useTranslations("pets");
  const { identity } = usePetSummary(pet, new Date());
  const { data, error, isFetching, refetch } = usePetVaccinationHistory(userId, pet.id, page, open);
  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(open && data && !error && !isFetching && page > lastPage);
  useEffect(() => {
    if (outOfRange) onPageChange(lastPage);
  }, [lastPage, onPageChange, outOfRange]);

  function content() {
    if (error) {
      const status = error instanceof ApiError ? error.statusCode : undefined;
      const messages: Record<number, string> = {
        400: t("invalidRequest"),
        401: pets("sign_in_required"),
        403: t("denied"),
        404: pets("details.not_found"),
      };
      const message = status && messages[status];
      return (
        <div className="space-y-3 p-5 text-center">
          <p role="alert">{message || t(error instanceof ZodError ? "invalid" : "error")}</p>
          {!message && (
            <Button disabled={isFetching} className="min-h-11" onClick={() => void refetch()}>
              {pets("retry")}
            </Button>
          )}
        </div>
      );
    }
    if (!data || outOfRange) {
      return (
        <div role="status" className="space-y-3 p-4">
          <span className="sr-only">{t("loading")}</span>
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-12 w-full" />
        </div>
      );
    }
    if (!data.items.length) return <p role="status" className="p-6 text-center">{t("empty")}</p>;
    return (
      <div aria-busy={isFetching} className="space-y-4">
        <ul className="divide-y rounded-2xl border bg-card">
          {data.items.map((item) => <VaccinationRow key={item.id} item={item} pet={pet} />)}
        </ul>
        <PetListPagination meta={data.meta} busy={isFetching} onChange={onPageChange}
          labels="pets.vaccinationHistory.pagination" />
      </div>
    );
  }

  return (
    <Accordion value={open ? ["history"] : []} onValueChange={(values) => onOpenChange(values.length > 0)}>
      <AccordionItem id="vaccination-history" value="history" className="scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AccordionTrigger className="min-h-11 items-center gap-3 text-2xl leading-8 font-semibold">
            <Syringe aria-hidden className="size-5 shrink-0 text-primary" />
            {t("title")}
          </AccordionTrigger>
          <CreateVaccinationDialog area="customer" userId={userId} pet={pet} identity={identity}
            checking={checking} open={creating} onOpenChange={onCreatingChange}
            onCreated={() => {
              onPageChange(1);
              onOpenChange(true);
            }} />
        </div>
        <AccordionContent className="pt-2 leading-6 motion-reduce:animate-none">{content()}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
