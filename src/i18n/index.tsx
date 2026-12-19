import React, { createContext, useContext, useState } from "react";
import en from "./locales/en.json";
import tr from "./locales/tr.json";

export type Locale = "en" | "tr";

const MESSAGES: Record<Locale, Record<string, string>> = {
  en,
  tr,
};

export const AVAILABLE_LOCALES: { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem("llm-compass-locale");
    return saved === "tr" ? "tr" : "en";
  });

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem("llm-compass-locale", next);
    document.documentElement.lang = next;
  };

  const t = (key: string, params?: Record<string, string | number>) => {
    let text = MESSAGES[locale][key] ?? MESSAGES.en[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{${k}}`, String(v));
      }
    }
    return text;
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
