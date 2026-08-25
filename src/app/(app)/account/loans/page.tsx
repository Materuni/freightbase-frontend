"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card, Badge, TextArea, TableSkeletonRows } from "@/components/primitives";
import { ConfirmModal } from "@/components/cash/ConfirmModal";
import { ListTabRibbon } from "@/components/ListFiltersCollapse";
import { errText, money } from "@/components/finance/formatters";
import { formatDisplayLabel } from "@/lib/textFormatting";
import type { Loan } from "@/components/finance/types";

type LoanTab = "mine" | "guarantor";

export default function AccountLoansPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = (searchParams.get("tab") === "guarantor" ? "guarantor" : "mine") as LoanTab;

  const [mine, setMine] = useState<Loan[]>([]);
  const [guarantor, setGuarantor] = useState<Loan[]>([]);
  const [loadingMine, setLoadingMine] = useState(true);
  const [loadingGuarantor, setLoadingGuarantor] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [act, setAct] = useState<{ loan: Loan; action: "approve" | "reject" } | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const loadMine = () => api.get("/api/v1/loans/mine/")
    .then((r) => setMine(r.data.results ?? r.data))
    .catch((e) => setError(errText(e, "Could not load your loans.")))
    .finally(() => setLoadingMine(false));

  const loadGuarantor = () => api.get("/api/v1/loans/as-guarantor/")
    .then((r) => setGuarantor(r.data.results ?? r.data))
    .catch((e) => setError(errText(e, "Could not load guarantor loans.")))
    .finally(() => setLoadingGuarantor(false));

  useEffect(() => { loadMine(); loadGuarantor(); }, []);

  const sortedMine = useMemo(
    () => [...mine].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [mine],
  );

  function setTab(next: LoanTab) {
    router.replace(next === "guarantor" ? "/account/loans?tab=guarantor" : "/account/loans");
  }

  async function decide() {
    if (!act) return;
    if (act.action === "reject" && !comment.trim()) {
      setError("A comment is required when rejecting.");
      return;
    }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/loans/${act.loan.id}/approve/`, { level: "guarantor", action: act.action, comment });
      setAct(null); setComment("");
      loadGuarantor();
    } catch (e) { setError(errText(e, "Decision failed.")); }
    finally { setBusy(false); }
  }

  const tabs = [
    { key: "mine", label: "My loans", count: mine.length },
    { key: "guarantor", label: "As guarantor", count: guarantor.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/account" className="text-sm font-semibold text-brand-600">← Account</Link>
          <h1 className="mt-2 text-2xl font-bold text-ink-900">Loans</h1>
          <p className="text-sm text-ink-500">Your loan requests and loans where you are named guarantor.</p>
        </div>
        <Link href="/account/loans/new"><Button type="button">Request loan</Button></Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <Card className="overflow-x-auto p-0">
        <ListTabRibbon items={tabs} value={tab} onChange={(k) => setTab(k as LoanTab)} />

        {tab === "mine" ? (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <tr>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Guarantor</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Chain</th>
                <th className="px-4 py-3">Repayment</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loadingMine && <TableSkeletonRows columns={6} />}
              {!loadingMine && sortedMine.map((row) => (
                <tr key={row.id} className="border-t border-ink-100">
                  <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                  <td className="px-4 py-3">{row.guarantor_name || "—"}</td>
                  <td className="px-4 py-3 text-ink-600">{row.created_at ? new Date(row.created_at).toLocaleDateString() : "—"}</td>
                  <td className="px-4 py-3 text-xs">
                    G {formatDisplayLabel(row.guarantor_approval_status)} · H {formatDisplayLabel(row.hod_approval_status)} · A {formatDisplayLabel(row.accountant_approval_status)} · M {formatDisplayLabel(row.final_approval_status)}
                  </td>
                  <td className="px-4 py-3"><Badge value={row.repayment_status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/account/loans/${row.id}`} className="text-xs font-semibold text-brand-600">View</Link>
                  </td>
                </tr>
              ))}
              {!loadingMine && sortedMine.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center">
                    <p className="text-ink-400">You have no loans yet.</p>
                    <Link href="/account/loans/new" className="mt-2 inline-block text-sm font-semibold text-brand-600">Request your first loan →</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs font-medium text-ink-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Your decision</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loadingGuarantor && <TableSkeletonRows columns={4} />}
              {!loadingGuarantor && guarantor.map((row) => (
                <tr key={row.id} className="border-t border-ink-100">
                  <td className="px-4 py-3 font-medium">{row.employee_name}</td>
                  <td className="px-4 py-3">{money(row.amount, row.currency)}</td>
                  <td className="px-4 py-3"><Badge value={row.guarantor_approval_status} /></td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link href={`/account/loans/${row.id}?from=guarantor`} className="rounded-lg bg-ink-100 px-3 py-1.5 text-xs font-semibold">View</Link>
                      {row.can_approve_at?.guarantor && (
                        <Button className="px-3 py-1.5 text-xs" onClick={() => setAct({ loan: row, action: "approve" })}>Approve</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loadingGuarantor && guarantor.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-ink-400">No loans name you as guarantor.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </Card>

      <ConfirmModal
        open={!!act}
        onClose={() => { setAct(null); setComment(""); }}
        onConfirm={decide}
        title={`${act?.action === "reject" ? "Reject" : "Approve"} as guarantor`}
        subtitle={act?.loan.employee_name}
        confirmLabel={act?.action === "reject" ? "Reject" : "Approve"}
        variant={act?.action === "reject" ? "danger" : "primary"}
        loading={busy}
      >
        <TextArea label="Comment" value={comment} onChange={(e) => setComment(e.target.value)} hint={act?.action === "reject" ? "Required when rejecting." : undefined} />
        {act?.action === "approve" && (
          <button type="button" className="mt-2 text-sm text-error-600" onClick={() => setAct(act ? { ...act, action: "reject" } : null)}>Reject instead</button>
        )}
      </ConfirmModal>
    </div>
  );
}
