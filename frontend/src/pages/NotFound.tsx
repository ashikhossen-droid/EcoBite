import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function NotFoundPage() {
  const { isBn } = useLanguage();

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-5xl font-bold text-primary-green">{isBn ? '৪০৪' : '404'}</p>
        <h1 className="mt-3 text-2xl font-bold text-dark-text">
          {isBn ? 'পৃষ্ঠাটি পাওয়া যায়নি' : 'Page not found'}
        </h1>
        <p className="mt-2 text-sm text-dark-text/70">
          {isBn
            ? 'আপনি যে পৃষ্ঠাটি খুঁজছেন তা সরানো হয়েছে বা অস্তিত্ব নেই।'
            : 'The page you are looking for does not exist or has been moved.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
          >
            {isBn ? 'হোমে ফিরুন' : 'Back to Home'}
          </Link>
          <Link
            to="/marketplace"
            className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
          >
            {isBn ? 'মার্কেটপ্লেস দেখুন' : 'Browse Marketplace'}
          </Link>
        </div>
      </div>
    </div>
  );
}
