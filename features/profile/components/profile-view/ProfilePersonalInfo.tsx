"use client";

import { useTranslations, useLocale } from "next-intl";
import { User, Mail, Phone, Calendar } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import { UserProfile } from "../../types/profile-user.types";
import { formatProfileDate } from "./utils/profile-view.utils";

interface ProfilePersonalInfoProps {
  profile: UserProfile;
}

export default function ProfilePersonalInfo({
  profile,
}: ProfilePersonalInfoProps) {
  const t = useTranslations("profile");
  const locale = useLocale();

  const infoRows = [
    { label: t("full_name"), value: profile.full_name, icon: User },
    { label: t("email"), value: profile.email, icon: Mail },
    {
      label: t("phone"),
      value: profile.phone || t("not_available"),
      icon: Phone,
    },
    {
      label: t("created_at"),
      value:
        formatProfileDate(profile.created_at, locale) || t("not_available"),
      icon: Calendar,
    },
    {
      label: t("updated_at"),
      value:
        formatProfileDate(profile.updated_at, locale) || t("not_available"),
      icon: Calendar,
    },
  ];

  return (
    <Card className="shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
      <CardHeader>
        <CardTitle>{t("personal_information")}</CardTitle>
        <CardDescription>{t("personal_info_description")}</CardDescription>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="divide-y">
          {infoRows.map((row) => (
            <div
              key={row.label}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <row.icon
                  className="h-5 w-5 text-muted-foreground shrink-0"
                  aria-hidden="true"
                />

                <p className="text-sm font-medium text-muted-foreground">
                  {row.label}
                </p>
              </div>

              <p className="text-sm font-semibold text-foreground wrap-break-word sm:text-right sm:ml-4">
                {row.value}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
