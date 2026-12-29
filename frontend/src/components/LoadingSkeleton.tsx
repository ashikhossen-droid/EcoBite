export interface LoadingSkeletonProps {
  variant?: 'grid' | 'list' | 'card' | 'detail';
  count?: number;
}

export function LoadingSkeleton({ variant = 'grid', count = 3 }: LoadingSkeletonProps) {
  if (variant === 'detail') {
    return (
      <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading details">
        <div className="h-72 w-full rounded-xl bg-slate-200/80" />
        <div className="h-8 w-2/3 rounded-lg bg-slate-200/80" />
        <div className="h-24 w-full rounded-xl bg-slate-200/70" />
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Loading list">
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-200/80" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 rounded bg-slate-200/80" />
              <div className="h-3 w-3/4 rounded bg-slate-200/60" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 space-y-3"
        aria-busy="true"
        aria-label="Loading card"
      >
        <div className="h-5 w-1/3 rounded bg-slate-200/80" />
        <div className="h-8 w-1/2 rounded bg-slate-200/80" />
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading items"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white"
        >
          <div className="aspect-[16/10] w-full bg-slate-200/80" />
          <div className="space-y-3 p-4">
            <div className="h-5 w-3/4 rounded bg-slate-200/80" />
            <div className="h-4 w-1/2 rounded bg-slate-200/60" />
            <div className="h-6 w-1/3 rounded bg-slate-200/80" />
          </div>
        </div>
      ))}
    </div>
  );
}
