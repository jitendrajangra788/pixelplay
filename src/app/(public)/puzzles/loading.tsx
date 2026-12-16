export default function ShopLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="h-8 w-52 animate-pulse rounded-full bg-[#1a1612]" />
      <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded-full bg-[#14110e]" />
      <div className="mt-8 h-14 animate-pulse rounded-2xl bg-[#14110e]" />
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="aspect-[4/5] animate-pulse rounded-2xl bg-[#14110e]" />
        ))}
      </div>
    </div>
  );
}
