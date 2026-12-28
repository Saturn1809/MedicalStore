interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[#E5E7EB]/70 ${className}`}
    />
  );
}

/**
 * Skeleton placeholder matching MedicineBrowser rows while paginating or searching.
 */
export function MedicineListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading medicines"
      className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white"
    >
      {Array.from({ length: rows }, (_, idx) => (
        <div
          key={idx}
          className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4 last:border-b-0"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-44 max-w-[70%]" />
            <Skeleton className="h-3.5 w-60 max-w-[85%]" />
            <Skeleton className="h-3 w-36 max-w-[55%]" />
          </div>
          <div className="shrink-0 space-y-2 text-right">
            <Skeleton className="ml-auto h-5 w-16 rounded-full" />
            <Skeleton className="ml-auto h-3.5 w-12" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading medicines...</span>
    </div>
  );
}
