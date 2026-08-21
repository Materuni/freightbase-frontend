"use client";
import Link from "next/link";
import { IconFile } from "@/components/icons";
import { CreateClearanceFileForm } from "@/components/clearance/CreateClearanceFileForm";

export default function CreateClearanceFilePage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconFile /></span>
            Create clearance file
          </h1>
          <p className="text-sm text-ink-500">Create a new clearance file for processing</p>
        </div>
        <Link href="/clearance" className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to clearance
        </Link>
      </div>
      <CreateClearanceFileForm />
    </div>
  );
}
