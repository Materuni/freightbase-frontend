"use client";
import Link from "next/link";
import { IconCash } from "@/components/icons";
import { CreateRequestForm } from "@/components/cash/CreateRequestForm";

export default function CreateCashRequestPage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconCash /></span>
            Create cash request
          </h1>
          <p className="text-sm text-ink-500">Submit a new cash request for approval</p>
        </div>
        <Link href="/cash" className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to requests
        </Link>
      </div>
      <CreateRequestForm />
    </div>
  );
}
