import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'bn';

const LANG_STORAGE_KEY = 'ecobite_lang';

function readInitialLanguage(): Language {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'bn' || saved === 'en') {
        return saved;
      }
    }
  } catch {
    // Ignore storage unavailability
  }
  return 'en';
}

export interface LanguageContextValue {
  lang: Language;
  isBn: boolean;
  setLang: (next: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANG_STORAGE_KEY, lang);
        document.documentElement.lang = lang;
        document.title =
          lang === 'bn'
            ? 'EcoBite — ভালো খাবার, কম দাম, শূন্য অপচয়'
            : 'EcoBite — Save Food. Save Money. Save the Planet.';
      }
    } catch {
      // Ignore storage unavailability
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isBn: lang === 'bn',
        setLang,
        toggleLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      isBn: false,
      setLang: () => {},
      toggleLang: () => {},
    };
  }
  return ctx;
}
