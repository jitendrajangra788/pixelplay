import { fieldClass, ghostButtonClass } from "@/lib/styles";

export function AdminSearch({
  placeholder,
  query,
  hidden,
}: {
  placeholder: string;
  query: string;
  hidden?: Record<string, string>;
}) {
  return (
    <form className="mb-4 flex max-w-xl gap-2" method="get">
      {Object.entries(hidden ?? {}).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null,
      )}
      <input name="q" defaultValue={query} placeholder={placeholder} className={fieldClass} />
      <button className={ghostButtonClass}>Search</button>
    </form>
  );
}

export function StatusPill({ on, onLabel, offLabel }: { on: boolean; onLabel: string; offLabel: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${on ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-500"}`}>
      {on ? onLabel : offLabel}
    </span>
  );
}
