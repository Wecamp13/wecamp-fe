"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const PETCARE_PRIMARY = "#8B3657";
const PETCARE_PRIMARY_HOVER = "#6F2945";

export default function ProfileSecurity() {
  const t = useTranslations("profile");
  const router = useRouter();

  return (
    <Card className="shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-center gap-2">
          <LockKeyhole
            className="h-5 w-5 text-muted-foreground"
            aria-hidden="true"
          />
          <CardTitle>{t("security")}</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {t("security_description")}
          </p>

          <Button
            onClick={() => router.push("/profile/change-password")}
            variant="default"
            className="w-full sm:w-auto"
            style={{ backgroundColor: PETCARE_PRIMARY }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = PETCARE_PRIMARY_HOVER;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = PETCARE_PRIMARY;
            }}
          >
            <LockKeyhole className="h-4 w-4 mr-2" aria-hidden="true" />
            {t("change_password")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
