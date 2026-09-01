"use client";
import { useSearchParams } from "next/navigation";
import { LoanDetail } from "@/components/finance/LoanDetail";

export default function MyLoanDetailPage() {
  const from = useSearchParams().get("from");
  if (from === "guarantor") {
    return <LoanDetail backHref="/account/guarantor-loans" backLabel="Guarantor loans" />;
  }
  return <LoanDetail backHref="/account/loans" backLabel="My loans" />;
}
