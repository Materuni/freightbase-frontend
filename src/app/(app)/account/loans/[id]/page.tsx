"use client";
import { useSearchParams } from "next/navigation";
import { LoanDetail } from "@/components/finance/LoanDetail";

export default function MyLoanDetailPage() {
  const from = useSearchParams().get("from");
  if (from === "guarantor") {
    return <LoanDetail backHref="/account/loans?tab=guarantor" backLabel="Loans" />;
  }
  return <LoanDetail backHref="/account/loans" backLabel="Loans" />;
}
