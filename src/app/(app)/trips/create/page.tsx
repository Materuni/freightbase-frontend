"use client";
import Link from "next/link";
import { IconLayers } from "@/components/icons";
import { CreateTripForm } from "@/components/trips/CreateTripForm";

export default function CreateTripPage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
            <span className="text-brand-500"><IconLayers className="h-5 w-5" /></span>
            Create trip
          </h1>
          <p className="text-sm text-ink-500">Plan a new transportation job with truck assignments</p>
        </div>
        <Link href="/trips" className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to trips
        </Link>
      </div>
      <CreateTripForm />
    </div>
  );
}
