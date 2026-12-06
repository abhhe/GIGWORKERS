import React, { createContext, useContext, useState } from 'react';
import { AppLanguage, translations } from '../i18n/translations';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('kaamsetu_lang');
    if (saved === 'hi' || saved === 'te') return saved;
    return 'en';
  });

  const setLang = (next: AppLanguage) => {
    setLangState(next);
    localStorage.setItem('kaamsetu_lang', next);
  };

  const t = (key: string) => translations[lang][key] ?? translations.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
