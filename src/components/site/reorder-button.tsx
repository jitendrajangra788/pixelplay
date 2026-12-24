"use client";

import { useRouter } from "next/navigation";
import { useShop } from "@/components/site/shop-provider";

export function ReorderButton({
  items,
  className = "",
  icon,
}: {
  items: { puzzleId: string | null; quantity: number }[];
  className?: string;
  icon?: React.ReactNode;
}) {
  const shop = useShop();
  const router = useRouter();
  const valid = items.filter((item) => Boolean(item.puzzleId));
  if (!valid.length) return null;

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        for (const item of valid) {
          if (item.puzzleId) shop.addCart({ id: item.puzzleId, kind: "puzzle" }, Math.min(20, Math.max(1, item.quantity)));
        }
        router.push("/cart");
      }}
    >
      {icon}
      Buy again
    </button>
  );
}
