"use client";
import { useTranslations } from "next-intl";

export default function Footer() {
  const t = useTranslations("index");

  return (
    <footer className="flex min-h-10 items-center justify-center border-t bg-background px-4 py-2 text-xs text-muted-foreground">
      © {new Date().getFullYear()} PetCare. All rights reserved.
    </footer>
  );
}
