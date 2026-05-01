"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, t, type Dict, type Locale } from "@/lib/i18n";

type Ctx = { locale: Locale; tr: Dict };

const LocaleContext = createContext<Ctx>({
  locale: DEFAULT_LOCALE,
  tr: t(DEFAULT_LOCALE),
});

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={{ locale, tr: t(locale) }}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): Ctx {
  return useContext(LocaleContext);
}
