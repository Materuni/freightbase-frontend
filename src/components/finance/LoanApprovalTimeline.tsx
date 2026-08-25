"use client";
import { Badge } from "@/components/primitives";
import type { Loan } from "@/components/finance/types";

const STEPS = [
  { key: "guarantor", label: "Guarantor", statusKey: "guarantor_approval_status" as const, commentKey: "guarantor_comment" as const, name: "guarantor_name" },
  { key: "hod", label: "Head of Department", statusKey: "hod_approval_status" as const, commentKey: "hod_comment" as const },
  { key: "accountant", label: "Head of Finance", statusKey: "accountant_approval_status" as const, commentKey: "accountant_comment" as const },
  { key: "management", label: "Management", statusKey: "final_approval_status" as const, commentKey: "management_comment" as const },
] as const;

function isCurrentStep(loan: Loan, index: number): boolean {
  const step = STEPS[index];
  const status = loan[step.statusKey];
  if (status === "rejected") return false;
  if (status === "pending") {
    for (let i = 0; i < index; i++) {
      const prior = loan[STEPS[i].statusKey];
      if (prior !== "approved" && prior !== "final_approval") return false;
    }
    return true;
  }
  return false;
}

function displayStatus(status: string) {
  if (status === "final_approval") return "approved";
  return status;
}

export function LoanApprovalTimeline({ loan }: { loan: Loan }) {
  return (
    <ol className="space-y-4">
      {STEPS.map((step, index) => {
        const status = loan[step.statusKey];
        const comment = loan[step.commentKey];
        const name = "name" in step ? loan[step.name as keyof Loan] : null;
        const current = isCurrentStep(loan, index);
        return (
          <li
            key={step.key}
            className={`relative rounded-xl border p-4 ${current ? "border-brand-300 bg-brand-50/40" : "border-ink-100 bg-white"}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink-900">{step.label}</p>
                {name ? <p className="text-xs text-ink-500">{String(name)}</p> : null}
              </div>
              <Badge value={displayStatus(status)} />
            </div>
            {comment ? <p className="mt-2 text-sm text-ink-600">{comment}</p> : null}
            {current && status === "pending" ? (
              <p className="mt-2 text-xs font-medium text-brand-700">Awaiting decision</p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
