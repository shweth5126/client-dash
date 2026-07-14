export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse bg-[hsl(var(--bg-tertiary))] rounded-2xl ${className}`} />;
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-40" />
      ))}
    </div>
  );
}
