"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";
import {
  dashboardRangeOptions,
  type DashboardRange,
} from "../api/dashboard-api";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/calendar-popover";

const MAX_DAYS = 90;

type Draft = { from?: Date; to?: Date };

function projectDateOffset(offsetDays: number) {
  // en-CA cho ra định dạng YYYY-MM-DD
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const date = new Date(`${today}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function parseDate(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toDateString(date: Date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

const display = (date?: Date) =>
  date ? toDateString(date).split("-").reverse().join("/") : "--/--/----";

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const countDays = (from: Date, to: Date) =>
  Math.round((to.getTime() - from.getTime()) / 86400000) + 1;

const wideQuery = "(min-width: 640px)";

function useIsWide() {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(wideQuery);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(wideQuery).matches,
    () => false
  );
}

const segment =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const active =
  "bg-background text-primary shadow-sm dark:bg-card dark:text-[#F2A8C0]";
const idle =
  "text-muted-foreground hover:bg-background/60 hover:text-foreground dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white";

export function DashboardRangeFilter({
  value,
  onChange,
}: {
  value: DashboardRange;
  onChange: (range: DashboardRange) => void;
}) {
  const t = useTranslations("dashboard");
  const isWide = useIsWide();
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState(() => ({
    from: parseDate(projectDateOffset(-29)),
    to: parseDate(projectDateOffset(0)),
  }));
  const [draft, setDraft] = useState<Draft>(applied);
  const isCustom = !("period" in value);
  const picking = Boolean(draft.from && !draft.to);

  function selectDay(day: Date) {
    // Lần bấm đầu chọn ngày bắt đầu, lần thứ hai chọn ngày kết thúc
    if (!draft.from || draft.to) return setDraft({ from: day });
    setDraft(
      day < draft.from
        ? { from: day, to: draft.from }
        : { from: draft.from, to: day }
    );
  }

  function apply() {
    const { from, to } = draft;
    if (!from || !to || countDays(from, to) > MAX_DAYS) return;
    setApplied({ from, to });
    onChange({ from_date: toDateString(from), to_date: toDateString(to) });
    setOpen(false);
  }

  return (
    <div
      role="group"
      aria-label={t("period")}
      className="grid w-full grid-cols-3 gap-1 rounded-xl bg-muted p-1 sm:flex sm:w-auto"
    >
      {dashboardRangeOptions
        .filter((option) => option !== "custom")
        .map((option) => {
          const selected = "period" in value && value.period === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              className={`${segment} ${selected ? active : idle}`}
              onClick={() =>
                onChange({ period: option as "7d" | "30d" | "90d" })
              }
            >
              {t(`periods.${option}`)}
            </button>
          );
        })}

      <Popover
        open={open}
        onOpenChange={(next: boolean) => {
          if (next) setDraft(applied); // bỏ lựa chọn chưa áp dụng
          setOpen(next);
        }}
      >
        <PopoverTrigger
          className={`${segment} col-span-3 ${isCustom ? active : idle}`}
        >
          <CalendarDays aria-hidden="true" className="size-4" />
          <span className="tabular-nums">
            {isCustom
              ? `${display(applied.from)} – ${display(applied.to)}`
              : t("periods.custom")}
          </span>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-auto max-w-[calc(100vw-1.5rem)] p-0"
        >
          <div className="grid grid-cols-2 gap-2 border-b p-3">
            {(["from", "to"] as const).map((key) => {
              const current =
                key === "from" ? !draft.from || Boolean(draft.to) : picking;
              return (
                <div
                  key={key}
                  className={`rounded-lg border px-3 py-2 ${
                    current ? "border-primary bg-primary/5" : ""
                  }`}
                >
                  <p className="text-xs text-muted-foreground">
                    {t(key === "from" ? "fromDate" : "toDate")}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums">
                    {display(draft[key])}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-center p-2">
            <Calendar
              mode="range"
              numberOfMonths={isWide ? 2 : 1}
              defaultMonth={
                isWide ? addDays(applied.to, -applied.to.getDate()) : applied.to
              }
              selected={{ from: draft.from, to: draft.to }}
              onSelect={(_range, day) => selectDay(day)}
              disabled={
                picking && draft.from
                  ? [
                      { before: addDays(draft.from, 1 - MAX_DAYS) },
                      { after: addDays(draft.from, MAX_DAYS - 1) },
                    ]
                  : undefined
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {draft.from && draft.to
                ? t("selectedDays", { count: countDays(draft.from, draft.to) })
                : t("pickEndDate", { max: MAX_DAYS })}
            </p>
            <div className="ml-auto flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="button"
                disabled={!draft.from || !draft.to}
                onClick={apply}
              >
                {t("applyRange")}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
