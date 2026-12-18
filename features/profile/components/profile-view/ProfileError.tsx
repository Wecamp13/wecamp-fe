"use client";

import { useTranslations } from "next-intl";
import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ProfileErrorProps {
  onRetry: () => void;
}

export default function ProfileError({ onRetry }: ProfileErrorProps) {
  const t = useTranslations("profile");

  return (
    <div className="customer-shell min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <AlertCircle
          className="h-16 w-16 text-destructive mx-auto mb-4"
          aria-hidden="true"
        />

        <h2 className="text-xl font-bold text-foreground mb-2">
          {t("load_error")}
        </h2>

        <p className="text-muted-foreground mb-6">{t("load_error")}</p>

        <Button onClick={onRetry} variant="outline" className="w-full">
          <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
          {t("retry")}
        </Button>
      </div>
    </div>
  );
}
