import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function Footer() {
  const { isBn } = useLanguage();

  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-green text-white">
            <Leaf className="h-4 w-4 text-fresh-green" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-primary-green">EcoBite</p>
            <p className="text-xs text-dark-text/65">
              {isBn
                ? 'খাবার বাঁচান। টাকা বাঁচান। পৃথিবী বাঁচান। (দোকানে গিয়ে নগদ দিন)'
                : 'Save Food. Save Money. Save the Planet. (Cash on Pickup)'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-dark-text/75">
          <Link to="/marketplace" className="hover:text-primary-green">
            {isBn ? 'মার্কেটপ্লেস' : 'Marketplace'}
          </Link>
          <Link to="/about" className="hover:text-primary-green">
            {isBn ? 'EcoBite সম্পর্কে' : 'About EcoBite'}
          </Link>
          <Link to="/support" className="hover:text-primary-green">
            {isBn ? 'সাহায্য ও খাদ্য নিরাপত্তা' : 'Support & Safety'}
          </Link>
          <Link to="/request-store" className="hover:text-primary-green">
            {isBn ? 'নতুন দোকান অনুরোধ' : 'Request Store'}
          </Link>
          <Link to="/register" className="hover:text-primary-green">
            {isBn ? 'যুক্ত হোন' : 'Partner With Us'}
          </Link>
        </div>
      </div>
    </footer>
  );
}
