"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft, PawPrint } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

export default function NotFoundPage() {
  const t = useTranslations("common");
  const router = useRouter();

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 py-12 text-foreground sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-24 top-1/2 size-64 -translate-y-1/2 rounded-full bg-secondary/70 blur-3xl dark:bg-secondary/40" />
        <div className="absolute -right-24 top-1/3 size-72 rounded-full bg-tertiary/70 blur-3xl dark:bg-tertiary/40" />
        <PawPrint
          className="absolute left-[8%] top-[16%] size-24 -rotate-12 text-primary/5 sm:size-32"
          strokeWidth={1.25}
        />
        <PawPrint
          className="absolute bottom-[12%] right-[8%] size-28 rotate-12 text-primary/5 sm:size-40"
          strokeWidth={1.25}
        />
      </div>

      <section className="relative z-10 w-full max-w-lg animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-500 ease-out motion-reduce:animate-none">
        <div className="rounded-3xl border border-border/70 bg-card/90 p-8 text-center shadow-xl shadow-primary/10 backdrop-blur-sm sm:p-12 dark:shadow-black/30">
          <div className="relative mx-auto mb-6 flex size-20 items-center justify-center rounded-2xl border border-border bg-secondary/70 text-primary">
            <PawPrint className="size-9" strokeWidth={1.75} aria-hidden="true" />
            <span className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border border-border bg-card text-primary/80 shadow-sm">
              <PawPrint className="size-3.5" aria-hidden="true" />
            </span>
          </div>

          <p className="bg-gradient-to-br from-primary via-primary to-primary/70 bg-clip-text text-7xl font-black leading-none tracking-tight text-transparent sm:text-8xl">
            404
          </p>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t("notFoundTitle")}
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t("notFoundDescription")}
          </p>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="min-h-11 rounded-xl"
              onClick={() => router.back()}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t("goBack")}
            </Button>

            <Link
              href="/"
              className={buttonVariants({
                size: "lg",
                className: "min-h-11 rounded-xl px-5",
              })}
            >
              {t("backToHome")}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
