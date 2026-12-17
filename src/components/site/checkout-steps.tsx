export function CheckoutSteps({ current }: { current: "cart" | "details" | "payment" | "done" }) {
  const steps = [
    ["cart", "Cart"],
    ["details", "Details"],
    ["payment", "Pay"],
    ["done", "Done"],
  ] as const;
  const index = steps.findIndex(([id]) => id === current);

  return (
    <div>
      <p className="mb-2 text-xs text-[#9a9080] sm:hidden">
        Step {index + 1} of {steps.length}
        <span className="font-semibold text-[#f3eee4]"> · {steps[index]?.[1]}</span>
      </p>
      <ol className="flex items-center justify-between gap-1 text-xs sm:justify-start sm:gap-2 sm:text-sm">
        {steps.map(([id, label], step) => (
          <li key={id} className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                step <= index
                  ? "bg-gradient-to-b from-[#e4c65a] to-[#b8962e] text-[#1a1408]"
                  : "border border-[#d4af37]/25 bg-[#14110e] text-[#9a9080]"
              }`}
            >
              {step + 1}
            </span>
            <span
              className={`hidden truncate sm:inline ${step <= index ? "font-semibold text-[#f3eee4]" : "text-[#9a9080]"}`}
            >
              {label}
            </span>
            {step < steps.length - 1 ? <span className="mx-0.5 hidden h-px w-6 bg-[#d4af37]/20 sm:mx-1 sm:block sm:w-8" /> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
