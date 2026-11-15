"use client";
import { parseAmountFromDisplay } from "@/lib/amountFormatting";
import { AmountInput } from "@/components/finance/AmountInput";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Field, TextArea, Select } from "@/components/primitives";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { resolveMyUserId } from "@/components/finance/me";
import { errText } from "@/components/finance/formatters";

export default function CreateLoanPage() {
  const router = useRouter();
  const email = useAuth((s) => s.email);
  const [form, setForm] = useState({ guarantor: "", amount: "", currency: "TZS", start_date: "", loan_term_months: "6", description: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setError(null);
    try {
      const employee = await resolveMyUserId(email);
      if (!employee) { setError("Could not resolve your employee record."); return; }
      await api.post("/api/v1/loans/", { ...form, amount: parseAmountFromDisplay(form.amount), employee, loan_term_months: Number(form.loan_term_months) });
      router.push("/account/loans");
    } catch (e) { setError(errText(e, "Could not create loan.")); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/account/loans" className="text-sm font-semibold text-brand-600">← My loans</Link>
      <div>
        <h1 className="text-2xl font-bold">Request a loan</h1>
        <p className="text-sm text-ink-500">Name a guarantor from the team. They must approve before HOD, accountant, and management.</p>
      </div>
      {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600">{error}</p>}
      <Card className="space-y-3 p-6">
        <EmployeeSelect label="Guarantor" value={form.guarantor} onChange={(guarantor) => setForm({ ...form, guarantor })} />
        <AmountInput label="Amount" currency={form.currency || "TZS"} value={form.amount} onValueChange={(amount) => setForm({ ...form, amount })} />
        <Select label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
          <option>TZS</option><option>USD</option><option>ZMW</option>
        </Select>
        <Field label="Start date" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
        <Field label="Term (months)" placeholder="e.g. 12" value={form.loan_term_months} onChange={(e) => setForm({ ...form, loan_term_months: e.target.value })} />
        <TextArea label="Description" placeholder="What is this loan for?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => router.push("/account/loans")}>Cancel</Button>
          <Button loading={busy} onClick={submit}>Submit request</Button>
        </div>
      </Card>
    </div>
  );
}
