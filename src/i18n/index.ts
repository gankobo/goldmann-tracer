import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import React from 'react';
import en from './en';
import ja from './ja';
import type { TranslationKey } from './en';

export type Locale = 'en' | 'ja';

const translations: Record<Locale, Record<string, string>> = { en, ja };

const STORAGE_KEY = 'goldmann-lang';

function getInitialLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'ja') return stored;
  } catch {
    // ignore
  }
  // Default based on browser language
  if (typeof navigator !== 'undefined' && navigator.language.startsWith('ja')) return 'ja';
  return 'en';
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>): string => {
      let value = translations[locale]?.[key] ?? translations.en[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return value;
    },
    [locale]
  );

  return React.createElement(
    I18nContext.Provider,
    { value: { locale, setLocale, t } },
    children
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

export function useT() {
  return useI18n().t;
}

/**
 * Get a translation outside of React (for export functions etc.).
 * Reads locale from localStorage directly.
 */
export function tStatic(key: string, params?: Record<string, string | number>): string {
  let locale: Locale = 'en';
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'ja') locale = stored;
  } catch {
    // ignore
  }
  let value = translations[locale]?.[key] ?? translations.en[key as TranslationKey] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return value;
}

export type { TranslationKey };
