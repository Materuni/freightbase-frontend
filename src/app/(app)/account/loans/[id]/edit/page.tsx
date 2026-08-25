"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { PageLoader } from "@/components/primitives";
import { IconInvoice } from "@/components/icons";
import { LoanForm, loanToFormValues } from "@/components/finance/LoanForm";
import { errText } from "@/components/finance/formatters";
import type { Loan } from "@/components/finance/types";

function canEditLoan(loan: Loan) {
  return (
    loan.guarantor_approval_status === "pending"
    && loan.hod_approval_status === "pending"
    && loan.accountant_approval_status === "pending"
    && loan.final_approval_status === "pending"
  );
}

export default function EditLoanPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get(`/api/v1/loans/${id}/`)
      .then((r) => {
        if (!canEditLoan(r.data)) {
          router.replace(`/account/loans/${id}`);
          return;
        }
        setLoan(r.data);
      })
      .catch((e) => setError(errText(e, "Could not load loan.")));
  }, [id, router]);

  if (error) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <Link href={`/account/loans/${id}`} className="text-sm font-semibold text-brand-600">← Loan detail</Link>
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (!loan) return <PageLoader />;

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconInvoice /></span>
            Edit loan request
          </h1>
          <p className="text-sm text-ink-500">You can change details only before any approval step has started.</p>
        </div>
        <Link href={`/account/loans/${id}`} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to loan
        </Link>
      </div>
      <LoanForm mode="edit" loanId={loan.id} initial={loanToFormValues(loan)} cancelHref={`/account/loans/${id}`} />
    </div>
  );
}
