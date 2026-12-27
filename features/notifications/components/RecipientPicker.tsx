"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useRecipientSearch } from "../hooks/use-recipient-search";
import type { NotificationRecipient } from "../schemas/send-notification.schema";

export const RECIPIENT_SEARCH_ID = "recipient-name";
const SEARCH_DELAY_MS = 300;

interface RecipientPickerProps {
  value: NotificationRecipient[];
  onChange: (recipients: NotificationRecipient[]) => void;
  error?: string;
  // Receives focus when the selection is refused.
  inputRef?: Ref<HTMLInputElement>;
}

export function RecipientPicker({
  value,
  onChange,
  error,
  inputRef,
}: RecipientPickerProps) {
  const t = useTranslations("notifications.send.recipients");
  const retryT = useTranslations("notifications");
  const [terms, setTerms] = useState({ full_name: "", email: "" });
  const [search, setSearch] = useState({ full_name: "", email: "", page: 1 });
  const { data, isPlaceholderData, isError, isFetching, refetch } =
    useRecipientSearch(search);
  const selectionRef = useRef<HTMLParagraphElement>(null);

  const full_name = terms.full_name.trim();
  const email = terms.email.trim();
  const isOutdated = full_name !== search.full_name || email !== search.email;

  useEffect(() => {
    if (!isOutdated) return;
    const timer = setTimeout(
      () => setSearch({ full_name, email, page: 1 }),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [isOutdated, full_name, email]);

  function searchNow(event: KeyboardEvent) {
    // Enter would submit the form around this field. While an input method is
    // composing a word, Enter only ends that word.
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (isOutdated) setSearch({ full_name, email, page: 1 });
  }

  const selectedIds = new Set(value.map(({ id }) => id));
  const remove = (id: string) =>
    onChange(value.filter((person) => person.id !== id));

  const totalPages = Math.max(1, data?.meta.total_pages ?? 1);
  // People were removed since this page was opened.
  if (data && !isPlaceholderData && search.page > totalPages) {
    setSearch({ ...search, page: totalPages });
  }

  function renderResults() {
    if (isError) {
      return (
        <div role="alert" className="space-y-3 p-6 text-center text-sm">
          <p>{t("load_error")}</p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            {retryT("retry")}
          </Button>
        </div>
      );
    }
    // An empty list that is being replaced says nothing about the new one.
    if (!data || (isPlaceholderData && !data.items.length)) {
      return (
        <p className="p-6 text-center text-sm text-muted-foreground">
          {t("loading")}
        </p>
      );
    }
    if (!data.items.length) {
      return <p className="p-6 text-center text-sm">{t("empty")}</p>;
    }

    return (
      <ul
        aria-label={t("list")}
        className={cn(
          "max-h-80 divide-y overflow-y-auto",
          isPlaceholderData && "opacity-60",
        )}
      >
        {data.items.map(({ id, full_name, email, is_active }) => {
          const isSelected = selectedIds.has(id);
          // One inactive recipient makes the server refuse everyone. Someone
          // deactivated after being chosen can still be taken out here.
          const isDisabled = !is_active && !isSelected;

          return (
            <li key={id}>
              <label
                className={cn(
                  "flex min-h-11 items-center gap-3 px-3 py-2 text-sm",
                  isDisabled
                    ? "cursor-not-allowed text-muted-foreground"
                    : "cursor-pointer hover:bg-muted/50",
                )}
              >
                <Checkbox
                  checked={isSelected}
                  disabled={isDisabled}
                  onCheckedChange={(checked) =>
                    checked
                      ? onChange([...value, { id, full_name, email }])
                      : remove(id)
                  }
                />
                <span className="min-w-0 flex-1 wrap-anywhere">
                  <span className="block font-medium">{full_name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {email}
                  </span>
                </span>
                {!is_active && <Badge variant="outline">{t("inactive")}</Badge>}
              </label>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <FieldSet
      className="min-w-0"
      aria-describedby={error && "recipients-error"}
    >
      <FieldLegend variant="label">{t("legend")}</FieldLegend>

      <div className="space-y-2">
        <p
          ref={selectionRef}
          role="status"
          tabIndex={-1}
          className="text-sm text-muted-foreground outline-none"
        >
          {t("selected", { count: value.length })}
        </p>
        {value.length > 0 && (
          <ul className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
            {value.map((person) => (
              <li
                key={person.id}
                className="flex max-w-full items-center rounded-md bg-muted py-1 pl-3 text-sm"
              >
                <span className="min-w-0 wrap-anywhere">
                  <span className="block">{person.full_name}</span>
                  {/* Names are not unique. */}
                  <span className="block text-xs text-muted-foreground">
                    {person.email}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("remove", {
                    name: person.full_name,
                    email: person.email,
                  })}
                  onClick={() => {
                    // The button disappears, so focus moves to the count.
                    selectionRef.current?.focus({ preventScroll: true });
                    remove(person.id);
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={RECIPIENT_SEARCH_ID}>
            {t("search_name")}
          </FieldLabel>
          <Input
            ref={inputRef}
            id={RECIPIENT_SEARCH_ID}
            type="search"
            autoComplete="off"
            aria-invalid={Boolean(error)}
            aria-describedby={error && "recipients-error"}
            value={terms.full_name}
            onChange={(event) =>
              setTerms({ ...terms, full_name: event.target.value })
            }
            onKeyDown={searchNow}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="recipient-email">{t("search_email")}</FieldLabel>
          <Input
            id="recipient-email"
            type="search"
            autoComplete="off"
            value={terms.email}
            onChange={(event) =>
              setTerms({ ...terms, email: event.target.value })
            }
            onKeyDown={searchNow}
          />
        </Field>
      </div>

      {error && (
        <FieldError id="recipients-error" className="wrap-anywhere">
          {error}
        </FieldError>
      )}

      <div
        className="overflow-hidden rounded-lg border bg-card"
        aria-busy={isFetching}
      >
        {renderResults()}
      </div>

      <p role="status" className="sr-only">
        {data && !isPlaceholderData && !isError
          ? t("found", { count: data.meta.total })
          : ""}
      </p>

      {data && !isError && totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          {/* Focusable when disabled, so paging by keyboard keeps its place. */}
          <Button
            type="button"
            variant="outline"
            className="h-11 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            disabled={search.page <= 1}
            focusableWhenDisabled
            onClick={() => setSearch({ ...search, page: search.page - 1 })}
          >
            {t("previous")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t("page", { page: search.page, total: totalPages })}
          </span>
          <Button
            type="button"
            variant="outline"
            className="h-11 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            // Until a new search is loaded, the number of pages is unknown.
            disabled={isPlaceholderData || search.page >= totalPages}
            focusableWhenDisabled
            onClick={() => setSearch({ ...search, page: search.page + 1 })}
          >
            {t("next")}
          </Button>
        </div>
      )}
    </FieldSet>
  );
}
