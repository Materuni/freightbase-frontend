"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { IconCash } from "@/components/icons";
import { CreateRequestForm } from "@/components/cash/CreateRequestForm";

export default function CreateCashRequestPage() {
  const searchParams = useSearchParams();
  const fromDeposits = searchParams.get("from") === "deposits";
  const isDeposit = searchParams.get("container_deposit") === "1";

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconCash /></span>
            {isDeposit ? "Create container deposit" : "Create cash request"}
          </h1>
          <p className="text-sm text-ink-500">
            {isDeposit
              ? "Submit a clearance request marked as a refundable container deposit."
              : "Submit a new cash request for approval"}
          </p>
        </div>
        <Link
          href={fromDeposits ? "/cash/deposits" : "/cash"}
          className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          {fromDeposits ? "← Back to deposits" : "← Back to requests"}
        </Link>
      </div>
      <CreateRequestForm />
    </div>
  );
}
