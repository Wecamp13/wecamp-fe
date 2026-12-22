import { Search, CalendarCheck, HeartPulse, ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

const STEPS = [
  { number: "01", icon: Search, key: "step1" },
  { number: "02", icon: CalendarCheck, key: "step2" },
  { number: "03", icon: HeartPulse, key: "step3" },
];

export async function HowItWorksSection() {
  const t = await getTranslations("index");

  return (
    <section className="py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
            {t("howItWorks.badge")}
          </p>

          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("howItWorks.heading")}
          </h2>

          <p className="mt-4 text-muted-foreground">
            {t("howItWorks.description")}
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={step.number} className="relative text-center">
                <div className="relative mx-auto mb-6 flex size-20 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-9" />

                  <span className="absolute -right-3 -top-3 flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {step.number}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-foreground">
                  {t(`howItWorks.${step.key}.title`)}
                </h3>

                <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-muted-foreground">
                  {t(`howItWorks.${step.key}.description`)}
                </p>

                {index !== STEPS.length - 1 && (
                  <ArrowRight className="absolute -right-5 top-8 hidden size-6 text-muted-foreground/40 md:block" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
