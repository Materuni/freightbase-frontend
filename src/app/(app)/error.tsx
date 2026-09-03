"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/primitives";
import { LogoMark } from "@/components/Logo";
import { reportError } from "@/lib/observability";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const reference = useMemo(() => error.digest || `UI-${Date.now().toString(36).toUpperCase()}`, [error.digest]);

  useEffect(() => {
    reportError(error, { area: "page", reference });
  }, [error, reference]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-4 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-ink-100 bg-white p-8 text-center shadow-card">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50"><LogoMark className="h-8" /></span>
        <h1 className="mt-5 font-display text-2xl font-extrabold text-ink-900">This page hit a problem</h1>
        <p className="mt-2 text-sm leading-6 text-ink-500">Your saved information is safe. Try loading this section again, or return to the dashboard.</p>
        <p className="mt-3 text-xs font-medium text-ink-400">Reference: {reference}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button type="button" onClick={reset}>Try again</Button>
          <Link href="/dashboard" className="inline-flex min-h-10 items-center justify-center rounded-xl border border-ink-200 px-4 text-sm font-semibold text-ink-700 hover:bg-ink-50">Dashboard</Link>
          <a href={`mailto:support@shehena.co.tz?subject=${encodeURIComponent(`App error ${reference}`)}`} className="inline-flex min-h-10 items-center justify-center px-3 text-sm font-semibold text-brand-600">Contact support</a>
        </div>
      </section>
    </div>
  );
}
