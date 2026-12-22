import {
  CalendarCheck,
  HeartHandshake,
  MapPinned,
  ShieldCheck,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

const FEATURES = [
  { icon: MapPinned, key: "feature1" },
  { icon: CalendarCheck, key: "feature2" },
  { icon: ShieldCheck, key: "feature3" },
  { icon: HeartHandshake, key: "feature4" },
];

export async function WhyChoosePetCareSection() {
  const t = await getTranslations("index");

  return (
    <section className="bg-muted/40 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
            {t("whyChoosePetCare.badge")}
          </p>

          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("whyChoosePetCare.heading")}
          </h2>

          <p className="mt-4 text-muted-foreground">
            {t("whyChoosePetCare.description")}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.key}
                className="rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-6" />
                </div>

                <h3 className="text-lg font-bold text-foreground">
                  {t(`whyChoosePetCare.${feature.key}.title`)}
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {t(`whyChoosePetCare.${feature.key}.description`)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
