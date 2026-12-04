import { formatDate } from "@/lib/utils";
import { orderTimeline, type TrackableOrder } from "@/lib/order-tracking";

export function OrderTracker({ order }: { order: TrackableOrder }) {
  const steps = orderTimeline(order);

  return (
    <ol className="space-y-0">
      {steps.map((step, index) => (
        <li key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className={`absolute left-[0.7rem] top-7 h-[calc(100%-1.25rem)] w-px ${
                step.state === "done" ? "bg-black" : "bg-neutral-200"
              }`}
            />
          ) : null}
          <span
            className={`relative mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
              step.state === "done"
                ? "border-black bg-black text-[#fff]"
                : step.state === "current"
                  ? "border-black bg-white text-black"
                  : "border-neutral-300 bg-neutral-50 text-neutral-400"
            }`}
          >
            {step.state === "done" ? "✓" : index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={`text-sm font-semibold ${step.state === "todo" ? "text-neutral-400" : "text-black"}`}>{step.label}</p>
              {step.at ? <p className="text-xs text-neutral-500">{formatDate(step.at)}</p> : null}
            </div>
            <p className={`mt-1 text-sm ${step.state === "todo" ? "text-neutral-400" : "text-neutral-600"}`}>{step.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
