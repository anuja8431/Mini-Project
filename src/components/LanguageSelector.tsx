import React, { useState, useRef, useEffect } from 'react';
import { useLanguage, SUPPORTED_LANGUAGES } from '../context/LanguageContext';
import { Globe, Check, ChevronDown } from 'lucide-react';

interface Props {
  variant?: 'navbar' | 'compact' | 'light';
}

export const LanguageSelector: React.FC<Props> = ({ variant = 'navbar' }) => {
  const { language, setLanguage, currentLanguageOption, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const buttonClasses =
    variant === 'light'
      ? 'flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/95 hover:bg-white border border-stone-300 text-stone-800 transition-colors shadow-2xs'
      : 'flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 transition-colors shadow-2xs';

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={buttonClasses}
        title={t('common.selectLanguage')}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={t('common.selectLanguage')}
      >
        <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span className="font-semibold text-stone-900">{currentLanguageOption.nativeName}</span>
        <ChevronDown className="w-3 h-3 text-stone-500 shrink-0" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-stone-200 py-1.5 z-50"
        >
          <div className="px-3 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider border-b border-stone-100 mb-1 flex items-center justify-between">
            <span>{t('common.selectLanguage')}</span>
          </div>

          <div className="divide-y divide-stone-50">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setLanguage(lang.code);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-950 font-bold'
                      : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-semibold">{lang.nativeName}</span>
                    <span className="text-[10px] text-stone-400 font-normal">{lang.name}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
