"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

import ChangePasswordForm from "./ChangePasswordForm";

export default function ChangePasswordPage() {
  const t = useTranslations("profile");

  return (
    <div className="customer-shell min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <Link
            href="/profile"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline mb-6"
          >
            <ArrowLeft aria-hidden className="size-4" />
            {t("back_to_profile")}
          </Link>

          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t("change_password")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("change_password_description")}
          </p>
        </header>

        <Card className="shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
          <CardContent className="pt-0">
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
