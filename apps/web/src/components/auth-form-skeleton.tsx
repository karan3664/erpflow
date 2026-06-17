export function AuthFormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-20 rounded bg-muted animate-pulse" />
          <div className="h-10 rounded-md bg-muted animate-pulse" />
        </div>
      ))}
      <div className="h-10 rounded-md bg-primary/20 animate-pulse" />
    </div>
  );
}
