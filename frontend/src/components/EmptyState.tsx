import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center shadow-xs">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-soft-bg text-primary-green">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-dark-text">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-dark-text/70">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
