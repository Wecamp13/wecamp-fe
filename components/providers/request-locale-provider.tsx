import { getLocale, getMessages, getTimeZone } from "next-intl/server";
import LocaleProvider from "./locale-provider";
import type { ReactNode } from "react";

export default async function RequestLocaleProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [locale, messages, timeZone] = await Promise.all([
    getLocale(),
    getMessages(),
    getTimeZone(),
  ]);

  return (
    <LocaleProvider locale={locale} messages={messages} timeZone={timeZone}>
      {children}
    </LocaleProvider>
  );
}
