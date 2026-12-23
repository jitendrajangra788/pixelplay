export default function AdminLoading() {
  return (
    <div className="animate-pulse" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="mb-4 h-28 rounded-2xl bg-[#1c1f26]/90" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-20 rounded-2xl border border-neutral-200 bg-white" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-16 rounded-2xl border border-neutral-200 bg-white" />
        ))}
      </div>
    </div>
  );
}
