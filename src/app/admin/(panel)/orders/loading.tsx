import { OrdersSkeleton } from "@/components/admin/orders-skeleton";

export default function OrdersLoading() {
  return (
    <>
      <div className="mb-4 h-24 animate-pulse rounded-2xl bg-neutral-200/70" />
      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-[4.5rem] animate-pulse rounded-2xl border border-neutral-200 bg-white" />
        ))}
      </div>
      <section className="rounded-2xl border border-neutral-200 bg-white">
        <div className="h-12 border-b border-neutral-200" />
        <div className="h-14 border-b border-neutral-100" />
        <OrdersSkeleton rows={6} />
      </section>
    </>
  );
}
