"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, Badge, Field, PageLoader } from "@/components/primitives";
import { Modal, ModalActions, ModalQuestion } from "@/components/Modal";
import { DocumentsPanel } from "@/components/DocumentsPanel";
import { IconFile } from "@/components/icons";

interface Letter {
  id: string; reference_number: string; subject: string; content: string; sent_to_name: string;
  category_name: string; language: string; approval_status: string; approved_by_email: string | null;
  signed_by_email: string | null; rejection_reason: string; letter_date: string; sent_date: string | null;
  created_by_email: string;
}

export default function LetterDetail() {
  const { id } = useParams<{ id: string }>();
  const [letter, setLetter] = useState<Letter | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = () => api.get(`/api/v1/letters/${id}/`).then((r) => setLetter(r.data)).catch(() => {});
  useEffect(() => { if (id) load(); }, [id]);

  async function act(action: "approve" | "sign" | "mark_sent") {
    setErr(null);
    try { await api.post(`/api/v1/letters/${id}/${action}/`, {}); load(); }
    catch (e: any) { setErr(e.response?.data?.detail ?? "Action failed."); }
  }

  async function reject(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try { await api.post(`/api/v1/letters/${id}/reject/`, { reason }); setRejectOpen(false); load(); }
    catch (e: any) { setErr(e.response?.data?.detail ?? "Couldn't reject."); }
    finally { setBusy(false); }
  }

  if (!letter) return <PageLoader />;

  return (
    <div>
      <Link href="/letters" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Letters</Link>

      <Card className="mt-4 mb-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-400">
              <IconFile className="h-3.5 w-3.5 text-brand-500" /> Letter
            </div>
            <div className="mt-1 text-2xl font-bold text-ink-900">{letter.reference_number}</div>
            <div className="mt-1 text-sm text-ink-500">{letter.subject || "(no subject)"} · To {letter.sent_to_name}</div>
          </div>
          <Badge value={letter.approval_status} />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs text-ink-400">Category</div><div className="text-sm font-medium text-ink-800">{letter.category_name}</div></div>
          <div><div className="text-xs text-ink-400">Language</div><div className="text-sm font-medium capitalize text-ink-800">{letter.language}</div></div>
          <div><div className="text-xs text-ink-400">Letter date</div><div className="text-sm font-medium text-ink-800">{letter.letter_date}</div></div>
          <div><div className="text-xs text-ink-400">Created by</div><div className="text-sm font-medium text-ink-800">{letter.created_by_email}</div></div>
        </div>
        {(letter.approved_by_email || letter.signed_by_email || letter.sent_date) && (
          <div className="mt-4 grid grid-cols-3 gap-4 border-t border-ink-100 pt-4 text-sm">
            {letter.approved_by_email && <div><div className="text-xs text-ink-400">Approved by</div><div className="font-medium text-ink-800">{letter.approved_by_email}</div></div>}
            {letter.signed_by_email && <div><div className="text-xs text-ink-400">Signed by</div><div className="font-medium text-ink-800">{letter.signed_by_email}</div></div>}
            {letter.sent_date && <div><div className="text-xs text-ink-400">Sent</div><div className="font-medium text-ink-800">{new Date(letter.sent_date).toLocaleString()}</div></div>}
          </div>
        )}
        {letter.rejection_reason && (
          <div className="mt-4 rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">
            <span className="font-semibold">Rejection reason:</span> {letter.rejection_reason}
          </div>
        )}
        {err && <p className="mt-3 text-sm text-error-600">{err}</p>}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-100 pt-4">
          {letter.approval_status === "pending" && (
            <>
              <Button onClick={() => act("approve")}>Approve</Button>
              <Button variant="ghost" onClick={() => { setReason(""); setErr(null); setRejectOpen(true); }}>Reject</Button>
            </>
          )}
          {letter.approval_status === "approved" && (
            <>
              <Button onClick={() => act("sign")}>Sign</Button>
              <Button onClick={() => act("mark_sent")}>Mark sent</Button>
            </>
          )}
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <h2 className="mb-3 font-semibold text-ink-900">Content</h2>
        <p className="whitespace-pre-wrap text-sm text-ink-700">{letter.content}</p>
      </Card>

      <DocumentsPanel appLabel="letters" modelName="letter" objectId={letter.id} />

      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Reject letter" tone="danger"
        subtitle={`${letter.reference_number} · ${letter.subject}`}>
        <form onSubmit={reject} className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-600">
            This returns the letter to draft. The sender can revise and resubmit.
          </p>
          <Field label="Reason" placeholder="Why is this letter being rejected?" value={reason} onChange={(e) => setReason(e.target.value)} required autoFocus />
          {err && <p className="text-sm text-error-600">{err}</p>}
          <ModalQuestion tone="danger">Reject this letter?</ModalQuestion>
          <ModalActions>
            <Button type="button" variant="ghost" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={busy} loadingLabel="Saving…">Reject letter</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  );
}
