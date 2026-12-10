import { WIZARD_STEPS } from "./wizardConfig";

export function Stepper({ currentStep }: { currentStep: number }) {
  return (
    <nav aria-label="Progress">
      <p className="text-sm text-zinc-500 sm:hidden">
        Step {currentStep} of {WIZARD_STEPS.length}:{" "}
        <span className="font-medium text-zinc-900">{WIZARD_STEPS[currentStep - 1]}</span>
      </p>

      <ol className="hidden items-center gap-2 sm:flex">
        {WIZARD_STEPS.map((label, index) => {
          const step = index + 1;
          const done = step < currentStep;
          const current = step === currentStep;

          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span
                aria-current={current ? "step" : undefined}
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium ${
                  done
                    ? "bg-zinc-900 text-white"
                    : current
                      ? "border-2 border-zinc-900 text-zinc-900"
                      : "border border-zinc-300 text-zinc-400"
                }`}
              >
                {done ? "✓" : step}
              </span>
              <span
                className={`text-sm ${current ? "font-medium text-zinc-900" : "text-zinc-500"}`}
              >
                {label}
              </span>
              {step < WIZARD_STEPS.length && <span className="h-px flex-1 bg-zinc-200" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
