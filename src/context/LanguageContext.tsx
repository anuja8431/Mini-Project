import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  SupportedLanguage,
  LanguageOption,
  SUPPORTED_LANGUAGES,
  translateKey
} from '../i18n';

export type { SupportedLanguage, LanguageOption };
export { SUPPORTED_LANGUAGES };

const STORAGE_KEY = 'yogya_aahar_language';
const LEGACY_STORAGE_KEY = 'applet_selected_language';

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (
    key: string,
    paramsOrDefault?: Record<string, string | number> | string,
    defaultText?: string
  ) => string;
  formatDate: (dateValue: string | Date) => string;
  formatDateTime: (dateValue: string | Date) => string;
  formatNumber: (num: number, options?: Intl.NumberFormatOptions) => string;
  supportedLanguages: LanguageOption[];
  currentLanguageOption: LanguageOption;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function isSupportedLanguage(val: string | null): val is SupportedLanguage {
  return val === 'en' || val === 'kn' || val === 'hi' || val === 'mr';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (isSupportedLanguage(saved)) {
        return saved;
      }
    } catch {
      // ignore storage access issues
    }
    return 'en';
  });

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore storage access issues
    }
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {
      // ignore
    }
  }, [language]);

  const currentLanguageOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const t = useCallback(
    (
      key: string,
      paramsOrDefault?: Record<string, string | number> | string,
      defaultText?: string
    ): string => {
      if (typeof paramsOrDefault === 'string') {
        return translateKey(language, key, undefined, paramsOrDefault);
      }
      return translateKey(language, key, paramsOrDefault, defaultText);
    },
    [language]
  );

  const formatDate = useCallback(
    (dateValue: string | Date): string => {
      try {
        const d = dateValue instanceof Date ? dateValue : new Date(dateValue);
        if (Number.isNaN(d.getTime())) return String(dateValue);
        return new Intl.DateTimeFormat(currentLanguageOption.localeTag, {
          year: 'numeric',
          month: 'short',
          day: '2-digit'
        }).format(d);
      } catch {
        return String(dateValue);
      }
    },
    [currentLanguageOption.localeTag]
  );

  const formatDateTime = useCallback(
    (dateValue: string | Date): string => {
      try {
        const d = dateValue instanceof Date ? dateValue : new Date(dateValue);
        if (Number.isNaN(d.getTime())) return String(dateValue);
        return new Intl.DateTimeFormat(currentLanguageOption.localeTag, {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }).format(d);
      } catch {
        return String(dateValue);
      }
    },
    [currentLanguageOption.localeTag]
  );

  const formatNumber = useCallback(
    (num: number, options?: Intl.NumberFormatOptions): string => {
      try {
        return new Intl.NumberFormat(currentLanguageOption.localeTag, options).format(num);
      } catch {
        return String(num);
      }
    },
    [currentLanguageOption.localeTag]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        formatDate,
        formatDateTime,
        formatNumber,
        supportedLanguages: SUPPORTED_LANGUAGES,
        currentLanguageOption
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
