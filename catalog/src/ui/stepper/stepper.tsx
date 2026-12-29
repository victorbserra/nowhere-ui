import { Check, WarningIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { useLocale } from "@/lib/locale";

export interface Step {
  title: string;
  description?: string;
  /** Something in it needs to be fixed. */
  problem?: boolean;
  optional?: boolean;
}

export interface StepperProps {
  steps: (string | Step)[];
  /** Position of the open step, from 0. Use `steps.length` when all are done. */
  current: number;
  /** `down` shows them one below the other, on any screen. */
  direction?: "across" | "down";
  /** Lets the person go back to a step that is done. */
  onStepChange?: (step: number) => void;
}

/** Shows where the person is. With `onStepChange`, the steps that are done are also buttons. */
export function Stepper({ steps, current, direction = "across", onStepChange }: StepperProps) {
  const { t } = useLocale();
  const down = direction === "down";
  return (
    <div>
      {!down && <p className="text-sm text-muted-foreground sm:hidden">{t("stepOf", { n: Math.min(current + 1, steps.length), total: steps.length })}</p>}
      <ol className={down ? "flex flex-col" : "hidden flex-wrap gap-x-6 gap-y-2 sm:flex"}>
        {steps.map((entry, index) => {
          const { title, description, problem, optional }: Step = typeof entry === "string" ? { title: entry } : entry;
          const body = (
            <>
              <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-xs", problem ? "border-danger text-danger" : index <= current ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{problem ? <WarningIcon weight="bold" /> : index < current ? <Check weight="bold" /> : index + 1}</span>
              <span>{title}{optional && <span className="font-normal text-muted-foreground"> ({t("optional")})</span>}{description && <span className="block text-xs font-normal text-muted-foreground">{description}</span>}</span>
              {problem ? <span className="sr-only">{t("stepProblem")}</span> : index < current && <span className="sr-only">{t("stepDone")}</span>}
            </>
          );
          const row = cn("flex gap-2 text-start", description ? "items-start" : "items-center");
          return (
            <li key={title} aria-current={index === current ? "step" : undefined} className={cn("relative text-sm", index === current ? "font-medium text-foreground" : "text-muted-foreground", down && "pb-6 last:pb-0 not-last:before:absolute not-last:before:start-3 not-last:before:top-7 not-last:before:bottom-1 not-last:before:w-px not-last:before:bg-border")}>
              {onStepChange && index < current ? <button type="button" onClick={() => onStepChange(index)} className={cn(row, "rounded-sm hover:text-foreground")}>{body}</button> : <span className={row}>{body}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
