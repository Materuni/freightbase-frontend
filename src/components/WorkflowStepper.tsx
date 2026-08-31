"use client";
import { IconCheck } from "@/components/icons";

export interface WorkflowStep {
  key: string | number;
  label: string;
  description?: string;
}

export function WorkflowStepper({ steps, current, onStepClick }: {
  steps: WorkflowStep[];
  current: number;
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className="grid gap-2 sm:grid-cols-[repeat(var(--step-count),minmax(0,1fr))]" style={{ "--step-count": steps.length } as React.CSSProperties}>
      {steps.map((step, index) => {
        const complete = index < current;
        const active = index === current;
        const content = (
          <>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold transition ${
              complete ? "border-brand-600 bg-brand-600 text-white"
                : active ? "border-brand-600 bg-white text-brand-700 ring-4 ring-brand-100"
                  : "border-ink-200 bg-ink-50 text-ink-400"
            }`}>
              {complete ? <IconCheck className="h-4 w-4" /> : index + 1}
            </span>
            <span className="min-w-0">
              <span className={`block text-xs font-bold sm:text-sm ${active ? "text-ink-900" : complete ? "text-brand-700" : "text-ink-400"}`}>
                {step.label}
              </span>
              {step.description && <span className="mt-0.5 hidden text-[11px] text-ink-400 lg:block">{step.description}</span>}
            </span>
          </>
        );
        return (
          <li key={step.key} className="relative">
            {index < steps.length - 1 && <span className={`absolute left-4 top-8 hidden h-px w-[calc(100%-1rem)] sm:block ${complete ? "bg-brand-500" : "bg-ink-200"}`} />}
            {onStepClick && complete ? (
              <button type="button" onClick={() => onStepClick(index)} className="relative z-[1] flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20">
                {content}
              </button>
            ) : (
              <div className="relative z-[1] flex items-center gap-3 rounded-xl p-2">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function WorkflowTimeline({ steps, current }: { steps: WorkflowStep[]; current: number }) {
  return <WorkflowStepper steps={steps} current={Math.max(0, Math.min(current, steps.length - 1))} />;
}
