"use client";
import Link from "next/link";
import { IconInvoice } from "@/components/icons";
import { LoanForm } from "@/components/finance/LoanForm";

export default function CreateLoanPage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconInvoice /></span>
            Request a loan
          </h1>
          <p className="text-sm text-ink-500">
            Submit a loan request for guarantor → HOD → Head of Finance → management approval.
          </p>
        </div>
        <Link href="/account/loans" className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to loans
        </Link>
      </div>
      <LoanForm mode="create" cancelHref="/account/loans" />
    </div>
  );
}
