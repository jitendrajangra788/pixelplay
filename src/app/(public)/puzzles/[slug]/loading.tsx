export default function ProductLoading() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-[1.75rem] bg-[#14110e]" />
      <div className="space-y-4 pt-2">
        <div className="h-4 w-28 animate-pulse rounded-full bg-[#1a1612]" />
        <div className="h-10 w-3/4 animate-pulse rounded-full bg-[#14110e]" />
        <div className="h-6 w-24 animate-pulse rounded-full bg-[#1a1612]" />
        <div className="h-20 w-full animate-pulse rounded-2xl bg-[#14110e]" />
        <div className="h-12 w-full animate-pulse rounded-full bg-[#1a1612]" />
      </div>
    </div>
  );
}
