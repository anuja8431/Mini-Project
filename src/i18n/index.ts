import en from './locales/en.json';
import kn from './locales/kn.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';

export type SupportedLanguage = 'en' | 'kn' | 'hi' | 'mr';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  localeTag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', localeTag: 'en-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', localeTag: 'kn-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', localeTag: 'hi-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', localeTag: 'mr-IN' }
];

type TranslationDict = Record<string, unknown>;

type LeafPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? LeafPaths<T[K], `${Prefix}${K}.`>
    : `${Prefix}${K}`;
}[keyof T & string];

export type TranslationKey = LeafPaths<typeof en>;

export const LOCALE_RESOURCES: Record<SupportedLanguage, TranslationDict> = {
  en,
  kn,
  hi,
  mr
};

const warnedMissingKeys = new Set<string>();

function resolvePath(obj: TranslationDict, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

function collectLeafKeys(obj: TranslationDict, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as TranslationDict, full));
    } else if (typeof v === 'string') {
      keys.push(full);
    }
  }
  return keys;
}

export function findMissingTranslationKeys(): Record<SupportedLanguage, string[]> {
  const enKeys = new Set(collectLeafKeys(LOCALE_RESOURCES.en));
  const result: Record<SupportedLanguage, string[]> = {
    en: [],
    kn: [],
    hi: [],
    mr: []
  };

  for (const lang of ['en', 'kn', 'hi', 'mr'] as SupportedLanguage[]) {
    const dict = LOCALE_RESOURCES[lang];
    for (const key of enKeys) {
      const val = resolvePath(dict, key);
      if (!val || !val.trim()) {
        result[lang].push(key);
      }
    }
  }
  return result;
}

if (import.meta.env.DEV) {
  const missing = findMissingTranslationKeys();
  for (const lang of ['kn', 'hi', 'mr'] as SupportedLanguage[]) {
    if (missing[lang].length > 0) {
      console.warn(
        `[i18n] Missing ${missing[lang].length} translation key(s) in "${lang}":`,
        missing[lang].slice(0, 15)
      );
    }
  }
}

export function translateKey(
  language: SupportedLanguage,
  key: string,
  params?: Record<string, string | number>,
  fallback?: string
): string {
  const dict = LOCALE_RESOURCES[language] || LOCALE_RESOURCES.en;
  let template = resolvePath(dict, key);
  if (!template) {
    if (import.meta.env.DEV && !warnedMissingKeys.has(`${language}:${key}`)) {
      warnedMissingKeys.add(`${language}:${key}`);
      console.warn(`[i18n] Missing key "${key}" for language "${language}".`);
    }
    template = resolvePath(LOCALE_RESOURCES.en, key) ?? fallback ?? key;
  }
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, token) =>
    params[token] !== undefined ? String(params[token]) : `{{${token}}}`
  );
}
