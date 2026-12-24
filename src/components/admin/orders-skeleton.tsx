export function OrdersSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading orders…</span>
      <ul className="divide-y divide-neutral-100">
        {Array.from({ length: rows }, (_, index) => (
          <li key={index} className="flex animate-pulse items-center gap-4 px-4 py-4">
            <span className="h-4 w-4 shrink-0 rounded bg-neutral-200" />
            <span className="grid flex-1 gap-1.5">
              <span className="h-3.5 w-24 rounded bg-neutral-200" />
              <span className="h-3 w-16 rounded bg-neutral-100" />
            </span>
            <span className="hidden flex-1 gap-1.5 sm:grid">
              <span className="h-3.5 w-32 rounded bg-neutral-200" />
              <span className="h-3 w-24 rounded bg-neutral-100" />
            </span>
            <span className="h-3.5 w-16 rounded bg-neutral-200" />
            <span className="hidden h-5 w-24 rounded-full bg-neutral-100 sm:block" />
            <span className="hidden h-8 w-20 rounded-lg bg-neutral-100 md:block" />
          </li>
        ))}
      </ul>
    </div>
  );
}
