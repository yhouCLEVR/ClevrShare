"use client";

interface StepDotsProps {
  totalSteps: number;
  currentStep: number;
}

const STEP_LABELS = ["Role", "Topics", "Level"];

export function StepDots({ totalSteps, currentStep }: StepDotsProps) {
  return (
    <div className="flex items-center justify-center gap-3">
      {Array.from({ length: totalSteps }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <div
            className={`rounded-full transition-all duration-300 ${
              i === currentStep
                ? "w-8 h-2.5 bg-clevr-medium-teal"
                : i < currentStep
                  ? "w-2.5 h-2.5 bg-clevr-medium-teal/60"
                  : "w-2.5 h-2.5 bg-clevr-cool-gray/40"
            }`}
          />
          <span
            className={`text-[10px] transition-colors duration-300 ${
              i === currentStep
                ? "text-clevr-medium-teal font-medium"
                : "text-clevr-cool-gray"
            }`}
          >
            {STEP_LABELS[i] ?? ""}
          </span>
        </div>
      ))}
    </div>
  );
}
