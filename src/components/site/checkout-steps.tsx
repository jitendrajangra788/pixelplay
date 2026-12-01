export function CheckoutSteps({ current }: { current: "details" | "payment" | "done" }) {
  const steps = [
    ["details", "Details"],
    ["payment", "Payment"],
    ["done", "Receipt"],
  ] as const;
  const index = steps.findIndex(([id]) => id === current);

  return (
    <ol className="flex items-center gap-2 text-sm">
      {steps.map(([id, label], step) => (
        <li key={id} className="flex items-center gap-2">
          <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${step <= index ? "bg-[#c6a15b] text-white" : "bg-[#eef0f6] text-[#6b7694]"}`}>
            {step + 1}
          </span>
          <span className={step <= index ? "font-semibold text-[#172044]" : "text-[#6b7694]"}>{label}</span>
          {step < steps.length - 1 ? <span className="mx-1 hidden h-px w-8 bg-[#e1e4ef] sm:block" /> : null}
        </li>
      ))}
    </ol>
  );
}
