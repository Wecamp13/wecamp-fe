import { useTranslations } from "next-intl";

export default function Footer() {
  const t = useTranslations("index");

  return (
    <footer className="flex min-h-10 items-center justify-center border-t bg-background px-4 py-2 text-xs text-muted-foreground">
      {t("footer.copyright", {
        year: 2027,
      })}
    </footer>
  );
}
