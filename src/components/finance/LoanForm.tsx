"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Card, Field, TextArea, Select } from "@/components/primitives";
import { AmountInput } from "@/components/finance/AmountInput";
import { EmployeeSelect } from "@/components/finance/EmployeeSelect";
import { resolveMyUserId } from "@/components/finance/me";
import { errText } from "@/components/finance/formatters";
import {
  formatAmountForAPI,
  formatAmountForDisplay,
  validateFormattedAmount,
} from "@/lib/amountFormatting";
import type { Loan } from "@/components/finance/types";

export type LoanFormValues = {
  guarantor: string;
  amount: string;
  currency: string;
  start_date: string;
  loan_term_months: string;
  description: string;
};

const CURRENCIES = [
  { value: "TZS", label: "Tanzanian Shilling (TZS)" },
  { value: "USD", label: "US Dollar (USD)" },
  { value: "ZMW", label: "Zambian Kwacha (ZMW)" },
];

function mapApiFieldErrors(e: unknown): Record<string, string> {
  const d = (e as { response?: { data?: Record<string, unknown> } })?.response?.data;
  if (!d || typeof d !== "object") return {};
  const errors: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) {
    if (k === "detail") continue;
    errors[k] = Array.isArray(v) ? v.join(" ") : String(v);
  }
  return errors;
}

function validate(values: LoanFormValues, displayAmount: string): Record<string, string> {
  const errors: Record<string, string> = {};
  const amountValidation = validateFormattedAmount(displayAmount, values.currency);
  if (!amountValidation.isValid) {
    errors.amount = amountValidation.error || "Invalid amount.";
  }
  const term = parseInt(values.loan_term_months, 10);
  if (Number.isNaN(term) || term < 1) {
    errors.loan_term_months = "Loan term must be at least 1 month.";
  }
  if (!values.start_date) {
    errors.start_date = "Start date is required.";
  } else {
    const start = new Date(values.start_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) errors.start_date = "Start date cannot be in the past.";
  }
  if (!values.description.trim()) errors.description = "Description is required.";
  return errors;
}

export function loanToFormValues(loan: Loan): LoanFormValues {
  return {
    guarantor: loan.guarantor || "",
    amount: loan.amount,
    currency: loan.currency,
    start_date: loan.start_date,
    loan_term_months: String(loan.loan_term_months),
    description: loan.description || "",
  };
}

export function LoanForm({
  mode,
  loanId,
  initial,
  cancelHref,
}: {
  mode: "create" | "edit";
  loanId?: string;
  initial?: LoanFormValues;
  cancelHref: string;
}) {
  const router = useRouter();
  const email = useAuth((s) => s.email);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [form, setForm] = useState<LoanFormValues>(
    initial ?? {
      guarantor: "",
      amount: "",
      currency: "TZS",
      start_date: "",
      loan_term_months: "12",
      description: "",
    },
  );
  const [displayAmount, setDisplayAmount] = useState(
    initial ? formatAmountForDisplay(initial.amount, initial.currency) : "",
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    resolveMyUserId(email).then(setMyUserId).catch(() => setMyUserId(null));
  }, [email]);

  useEffect(() => {
    if (initial) {
      setForm(initial);
      setDisplayAmount(formatAmountForDisplay(initial.amount, initial.currency));
    }
  }, [initial]);

  function clearField(name: string) {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function handleCurrencyChange(currency: string) {
    setForm((prev) => ({ ...prev, currency }));
    if (displayAmount) {
      setDisplayAmount(formatAmountForDisplay(formatAmountForAPI(displayAmount), currency));
    }
    clearField("currency");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate(form, displayAmount);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length) return;

    setBusy(true);
    try {
      const payload = {
        guarantor: form.guarantor || null,
        amount: formatAmountForAPI(displayAmount),
        currency: form.currency,
        start_date: form.start_date,
        loan_term_months: Number(form.loan_term_months),
        description: form.description.trim(),
      };

      if (mode === "create") {
        const employee = await resolveMyUserId(email);
        if (!employee) {
          setFormError("Could not resolve your employee record.");
          return;
        }
        const { data } = await api.post("/api/v1/loans/", { ...payload, employee });
        router.push(`/account/loans/${data.id}`);
      } else if (loanId) {
        await api.patch(`/api/v1/loans/${loanId}/`, payload);
        router.push(`/account/loans/${loanId}`);
      }
    } catch (e) {
      const mapped = mapApiFieldErrors(e);
      if (Object.keys(mapped).length) setFieldErrors(mapped);
      else setFormError(errText(e, mode === "create" ? "Could not create loan." : "Could not save changes."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="w-full overflow-hidden">
      <div className="border-b border-ink-100 px-6 py-4">
        <h2 className="text-lg font-semibold text-ink-900">Loan details</h2>
        <p className="text-sm text-ink-500">
          {mode === "create"
            ? "Fill in the amount, term, and purpose. Your guarantor must approve before the approval chain continues."
            : "Update your request before any approval step has started."}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-6 p-6">
        <EmployeeSelect
          label="Guarantor"
          value={form.guarantor}
          onChange={(guarantor) => { setForm({ ...form, guarantor }); clearField("guarantor"); }}
          hint="A colleague who agrees to vouch for this loan. They must approve first."
          excludeUserIds={myUserId ? [myUserId] : undefined}
        />
        {fieldErrors.guarantor && <p className="-mt-4 text-sm text-error-600">{fieldErrors.guarantor}</p>}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <AmountInput
              label="Amount *"
              value={displayAmount}
              currency={form.currency}
              onValueChange={(v) => { setDisplayAmount(v); clearField("amount"); }}
              required
            />
            {fieldErrors.amount && <p className="mt-1 text-sm text-error-600">{fieldErrors.amount}</p>}
          </div>
          <Select
            label="Currency *"
            value={form.currency}
            onChange={(e) => handleCurrencyChange(e.target.value)}
          >
            {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field
            label="Start date *"
            type="date"
            value={form.start_date}
            onChange={(e) => { setForm({ ...form, start_date: e.target.value }); clearField("start_date"); }}
            error={fieldErrors.start_date}
            required
          />
          <Field
            label="Term (months) *"
            type="number"
            min={1}
            value={form.loan_term_months}
            onChange={(e) => { setForm({ ...form, loan_term_months: e.target.value }); clearField("loan_term_months"); }}
            error={fieldErrors.loan_term_months}
            required
            hint="Repayments are spread evenly across this period."
          />
        </div>

        <TextArea
          label="Description *"
          value={form.description}
          onChange={(e) => { setForm({ ...form, description: e.target.value }); clearField("description"); }}
          error={fieldErrors.description}
          required
          rows={4}
          placeholder="Briefly explain why you need this loan…"
        />

        {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</p>}

        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-6">
          <Button type="button" variant="ghost" onClick={() => router.push(cancelHref)}>Cancel</Button>
          <Button type="submit" loading={busy} loadingLabel={mode === "create" ? "Submitting…" : "Saving…"}>
            {mode === "create" ? "Submit request" : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
