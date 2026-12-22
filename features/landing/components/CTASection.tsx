import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Heart, PawPrint } from "lucide-react";

export async function CTASection() {
  const t = await getTranslations("index");

  return (
    <section className="px-4 pb-20 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-6 py-16 text-primary-foreground sm:px-12 lg:px-20">
        <div className="pointer-events-none absolute -right-10 -top-16 opacity-10">
          <PawPrint className="size-64 rotate-12" />
        </div>

        <div className="pointer-events-none absolute -bottom-12 right-48 opacity-10">
          <Heart className="size-40" />
        </div>

        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-medium">
            <Heart className="size-4" />
            {t("cta.badge")}
          </div>

          <h2 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
            {t("cta.heading")}
          </h2>

          <p className="mt-5 max-w-xl text-base leading-7 text-primary-foreground/80">
            {t("cta.description")}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/clinics"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-background px-6 py-3 font-semibold text-foreground transition-colors hover:bg-background/90"
            >
              {t("cta.exploreClinics")}
              <ArrowRight className="size-4" />
            </Link>

            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-xl border border-primary-foreground/40 px-6 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
            >
              {t("cta.createAccount")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
