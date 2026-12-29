import { AlertTriangle, RotateCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel,
}: ErrorStateProps) {
  const { isBn } = useLanguage();

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-white px-6 py-8 text-center shadow-xs"
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-dark-text">
        {title ?? (isBn ? 'কিছু একটা সমস্যা হয়েছে' : 'Something went wrong')}
      </h3>
      <p className="mt-1 max-w-md text-sm text-dark-text/75">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          <span>{retryLabel ?? (isBn ? 'আবার চেষ্টা করুন' : 'Retry')}</span>
        </button>
      )}
    </div>
  );
}
