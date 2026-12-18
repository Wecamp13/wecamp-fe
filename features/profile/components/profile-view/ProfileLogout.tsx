"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AuthService } from "@/api/auth-service";
import { toast } from "@/components/ui/toast";

export default function ProfileLogout() {
  const t = useTranslations("profile");
  const router = useRouter();

  const handleLogout = () => {
    AuthService.clearTokens();

    toast.add({
      type: "info",
      description: t("logout"),
      priority: "high",
    });

    router.push("/login");
  };

  return (
    <Card className="border-destructive/20 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)] transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-center gap-2">
          <LogOut className="h-5 w-5 text-destructive" aria-hidden="true" />
          <CardTitle className="text-destructive">
            {t("logout_title")}
          </CardTitle>
        </div>

        <CardDescription>{t("logout_description")}</CardDescription>
      </CardHeader>

      <CardContent className="pt-0">
        <Button onClick={handleLogout} variant="destructive" className="w-full">
          <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
          {t("logout")}
        </Button>
      </CardContent>
    </Card>
  );
}
