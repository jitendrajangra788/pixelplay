"use client";

import { useState } from "react";
import { ArrowUpRight, Truck } from "lucide-react";
import { OrderTrackingForm } from "@/components/admin/order-fulfillment-forms";

export function TrackingEditor({
  orderId,
  trackingCode,
  carrier,
  trackingUrl,
}: {
  orderId: string;
  trackingCode: string;
  carrier: string;
  trackingUrl: string;
}) {
  const hasSaved = Boolean(trackingCode?.trim() || carrier?.trim() || trackingUrl?.trim());
  const [editing, setEditing] = useState(!hasSaved);
  const trackHref = trackingUrl?.trim() || null;

  if (!editing && hasSaved) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-3">
          <p className="text-sm font-semibold text-neutral-950">{trackingCode || "Tracking saved"}</p>
          <p className="mt-0.5 text-xs text-neutral-500">{carrier || "Carrier not set"}</p>
          <div className="mt-2.5 flex flex-wrap gap-3">
            {trackHref ? (
              <a href={trackHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#8f7320] hover:underline">
                <Truck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Track parcel
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            ) : null}
            <button type="button" onClick={() => setEditing(true)} className="text-xs font-semibold text-neutral-600 hover:text-neutral-900">
              Edit tracking
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {hasSaved ? (
        <button type="button" onClick={() => setEditing(false)} className="text-[11px] font-medium text-neutral-500 hover:text-neutral-800">
          Cancel edit
        </button>
      ) : null}
      <OrderTrackingForm orderId={orderId} trackingCode={trackingCode} carrier={carrier} trackingUrl={trackingUrl} />
    </div>
  );
}
