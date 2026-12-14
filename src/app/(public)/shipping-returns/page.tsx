import type { Metadata } from "next";
import { EmptyNote, PageHeader, PageShell } from "@/components/site/chrome";

export const metadata: Metadata = {
  title: "Shipping & Returns",
  description: "Shipping and returns for A3 IQ Puzzles.",
};

export default function ShippingReturnsPage() {
  return (
    <PageShell narrow>
      <PageHeader eyebrow="Policy" title="Shipping & returns" text="Full policy details live on our main shipping page." />
      <div className="mt-8 sm:mt-10">
        <EmptyNote href="/shipping" action="Read shipping policy">
          This page is a shortcut. For rates, delivery times, and returns, see the shipping & returns policy.
        </EmptyNote>
      </div>
    </PageShell>
  );
}