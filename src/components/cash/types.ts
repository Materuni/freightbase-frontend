/** Shared shape of a cash request as the backend's CashRequestSerializer
 * returns it (apps/cash/serializers/request.py) — kept in one place so the
 * list page, detail page, and the three action modals don't each define a
 * slightly-different subset and drift apart. */
export interface Approval {
  id: string;
  level: number;
  approver: string;
  approver_email: string;
  approver_name: string;
  status: string;
  approved_amount: string | null;
  notes: string;
  decided_at: string;
}

export interface CashRequest {
  id: string;
  request_number: string;
  description: string;
  category: string | null;
  category_name: string | null;
  service_provider: string | null;
  is_office_request: boolean;
  is_file_request: boolean;
  is_transportation_request: boolean;
  is_iou_request: boolean;
  currency: string;
  amount_requested: string;
  amount_approved: string;
  amount_paid: string;
  transaction_charges: string;
  urgency: string;
  preferred_payment_method: string;
  payment_status: "not_paid" | "partially_paid" | "paid";
  requested_by: string;
  requested_by_email: string;
  requested_by_name: string;
  approval_status: "pending" | "approved" | "rejected";
  approved_by: string | null;
  approved_at: string | null;
  approval_notes: string;
  required_approval_levels: number;
  approvals: Approval[];
  status: string;
  branch: string | null;
  bulk_payment_batch: string | null;
  trip: string | null;
  clearance_file: string | null;
  vehicle: string | null;
  can_approve?: boolean;
  can_reject?: boolean;
  can_pay?: boolean;
  can_cancel_payment?: boolean;
  created_at: string;
  updated_at: string;
}

/** Which approval level (1-based) is still awaiting a decision, computed
 * the same way the backend's CashRequest.next_required_level() does — for
 * *display* only (e.g. "Level 2 of 2"); the backend's own check at submit
 * time is what actually enforces it. */
export function nextRequiredLevel(cr: Pick<CashRequest, "approval_status" | "required_approval_levels" | "approvals">) {
  if (cr.approval_status !== "pending") return null;
  const decided = new Set(cr.approvals.map((a) => a.level));
  for (let level = 1; level <= cr.required_approval_levels; level++) {
    if (!decided.has(level)) return level;
  }
  return null;
}

export const CLASSIFICATION_TAGS: { key: keyof CashRequest; label: string }[] = [
  { key: "is_office_request", label: "Office" },
  { key: "is_file_request", label: "File" },
  { key: "is_transportation_request", label: "Trip" },
  { key: "is_iou_request", label: "IOU" },
];
