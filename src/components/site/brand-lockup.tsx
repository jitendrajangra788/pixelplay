export function BrandLockup({ name, large = false }: { name: string; large?: boolean }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const second = rest.join(" ");

  return (
    <span className="flex min-w-0 items-center gap-3">
      <img
        src="/brand/a3-iq-puzzles.webp"
        alt=""
        className={large ? "h-20 w-20 rounded-2xl bg-[#161411] object-contain ring-1 ring-[#c6a15b]" : "h-14 w-14 rounded-2xl bg-[#161411] object-contain ring-1 ring-[#c6a15b] sm:h-16 sm:w-16"}
      />
      <span className="min-w-0 leading-none">
        <span className={`block font-display font-semibold tracking-tight text-[#2a2118] ${large ? "text-2xl" : "text-xl"}`}>{first}</span>
        {second ? <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9a7428]">{second}</span> : null}
      </span>
    </span>
  );
}
