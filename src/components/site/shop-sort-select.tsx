"use client";

export function ShopSortSelect({ defaultValue, className = "" }: { defaultValue: string; className?: string }) {
  return (
    <select
      name="sort"
      defaultValue={defaultValue}
      aria-label="Sort"
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
      className={className}
    >
      <option value="newest">Sort: Newest</option>
      <option value="name">Sort: Name A–Z</option>
    </select>
  );
}
