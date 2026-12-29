import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function ScrollToTopButton() {
  const { pathname } = useLocation();
  const { isBn } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      aria-label={isBn ? 'উপরে ফিরে যান' : 'Scroll to top'}
      className="fixed right-4 bottom-20 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-primary-green shadow-md transition hover:-translate-y-0.5 hover:border-fresh-green hover:bg-soft-bg md:bottom-6"
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
