"use client";
/* Stand-in for a payment provider's hosted page. Only works when the API runs
   with PAYMENT_PROVIDER=sandbox (development); real providers send the payer
   to their own page and back to /billing?checkout=<id>. */
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card } from "@/components/primitives";

interface Checkout { id: string; plan: { name: string }; months: number; amount: string; currency: string; status: string }

function Sandbox() {
  const params = useSearchParams();
  const router = useRouter();
  const ref = params.get("ref") || "";
  const id = params.get("checkout") || "";
  const [c, setC] = useState<Checkout | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (id) api.get(`/api/v1/billing/checkouts/${id}/`).then((r) => setC(r.data)).catch(() => setErr("Couldn't find this payment."));
  }, [id]);

  async function finish(outcome: "paid" | "failed") {
    setBusy(outcome); setErr(null);
    try {
      await api.post("/api/v1/billing/sandbox/complete/", { reference: ref, outcome });
      router.replace(`/billing?checkout=${id}`);
    } catch { setErr("The sandbox is off on this server (PAYMENT_PROVIDER isn't sandbox)."); setBusy(null); }
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <Card className="p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-warning-600">Test payment · no money moves</p>
        <h1 className="mt-2 text-xl font-bold text-ink-900">Sandbox checkout</h1>
        {c && (
          <div className="mt-4 rounded-xl bg-ink-50 px-4 py-3 text-sm">
            <p className="text-ink-600">{c.plan.name} · {c.months} month{c.months === 1 ? "" : "s"}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink-900">{c.currency} {Number(c.amount).toLocaleString()}</p>
            <p className="mt-1 text-xs text-ink-500">Reference {ref}</p>
          </div>
        )}
        {err && <p className="mt-3 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{err}</p>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="secondary" loading={busy === "failed"} disabled={!!busy} onClick={() => finish("failed")}>Decline</Button>
          <Button loading={busy === "paid"} disabled={!!busy || c?.status !== "pending"} onClick={() => finish("paid")}>Pay</Button>
        </div>
      </Card>
    </div>
  );
}

export default function SandboxCheckoutPage() {
  return <Suspense fallback={null}><Sandbox /></Suspense>;
}
