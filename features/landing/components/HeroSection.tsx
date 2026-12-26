"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import Image from "next/image";

export function HeroSection() {
  const t = useTranslations("index");

  return (
    <section className="pet-hero relative overflow-hidden bg-background">
      <style>
        {`
          @keyframes fadeUp {
            from {
              opacity: 0;
              transform: translateY(12px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes fadeIn {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }

          .animate-fade-up {
            animation: fadeUp 0.7s ease-out forwards;
          }

          .animate-fade-in {
            animation: fadeIn 0.8s ease-out forwards;
          }
        `}
      </style>

      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-[-10%] top-[-10%] size-[500px] rounded-full bg-primary/10 blur-[128px] dark:bg-primary/20" />

        <div className="absolute bottom-[-10%] right-[-10%] size-[600px] rounded-full bg-secondary/20 blur-[128px] dark:bg-secondary/10" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
          {/* Hero content */}
          <div className="space-y-6">
            <h1 className="animate-fade-up text-4xl font-bold leading-tight tracking-tight text-foreground lg:text-6xl">
              {t("hero.heading")}
            </h1>

            <p className="animate-fade-up max-w-lg text-lg leading-relaxed text-muted-foreground lg:text-xl">
              {t("hero.description")}
            </p>

            <Link href="/clinics" className="inline-block animate-fade-up">
              <Button size="lg" className="w-auto">
                {t("hero.cta")}
                <ArrowRight className="ml-2 size-5" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          {/* Hero visual */}
          {/* <div className="flex justify-center">
            <div className="animate-fade-in relative aspect-video w-full max-w-lg overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 via-transparent to-secondary/20 shadow-2xl">
              <div className="absolute inset-0 flex items-center justify-center">
                <svg
                  className="size-24 text-primary/20"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a6 6 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                  />
                </svg>
              </div>
            </div>
          </div> */}
          <div className="animate-fade-in relative flex justify-center">
            <div className="relative aspect-[4/3] w-full max-w-xl overflow-hidden rounded-2xl">
              <Image
                src="/images/petcare-hero-2.png"
                alt="Veterinarian caring for a dog and cat"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-right"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
