import en from './locales/en.json';
import kn from './locales/kn.json';
import hi from './locales/hi.json';

export type SupportedLanguage = 'en' | 'kn' | 'hi';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  localeTag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', localeTag: 'en-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', localeTag: 'kn-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', localeTag: 'hi-IN' }
];

type TranslationDict = Record<string, unknown>;

export const LOCALE_RESOURCES: Record<SupportedLanguage, TranslationDict> = {
  en,
  kn,
  hi
};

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

export function translateKey(
  language: SupportedLanguage,
  key: string,
  params?: Record<string, string | number>,
  fallback?: string
): string {
  const dict = LOCALE_RESOURCES[language] || LOCALE_RESOURCES.en;
  let template = resolvePath(dict, key);
  if (!template) {
    template = resolvePath(LOCALE_RESOURCES.en, key) ?? fallback ?? key;
  }
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, token) =>
    params[token] !== undefined ? String(params[token]) : `{{${token}}}`
  );
}
