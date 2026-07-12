"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepDefinition {
  id: string;
  label: string;
}

export function Stepper({
  steps,
  currentIndex,
  onStepClick,
}: {
  steps: StepDefinition[];
  currentIndex: number;
  /** Only steps before the current one are clickable (to go back). */
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className="flex items-center gap-1 sm:gap-2" aria-label="Booking steps">
      {steps.map((step, index) => {
        const isComplete = index < currentIndex;
        const isCurrent = index === currentIndex;
        return (
          <li key={step.id} className="flex flex-1 items-center gap-1 sm:gap-2">
            <button
              type="button"
              disabled={!isComplete || !onStepClick}
              onClick={() => onStepClick?.(index)}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 transition-colors sm:px-2",
                isComplete && onStepClick
                  ? "hover:bg-secondary cursor-pointer"
                  : "cursor-default"
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  isComplete
                    ? "bg-rose text-rose-foreground"
                    : isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                )}
              >
                {isComplete ? (
                  <CheckIcon className="size-3.5" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "hidden truncate text-sm sm:block",
                  isCurrent
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </button>
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px flex-1",
                  index < currentIndex ? "bg-rose" : "bg-border"
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
