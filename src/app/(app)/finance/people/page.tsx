"use client";

import { ApiWorkbench, type WorkbenchAction, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconCalendar } from "@/components/icons";

const currencies = ["TZS", "USD", "ZMW"].map((value) => ({ value, label: value }));
const methods = ["cash", "bank", "cheque", "mobile"].map((value) => ({ value, label: value }));
const leaveActions: WorkbenchAction[] = [
  { label: "Approve", path: (row) => `/api/v1/leave-requests/${row.id}/approve/`, show: (row) => row.approval_status === "pending", fields: [{ name: "comment", label: "Approval comment", type: "textarea" }] },
  { label: "Reject", tone: "error", path: (row) => `/api/v1/leave-requests/${row.id}/reject/`, show: (row) => row.approval_status === "pending", fields: [{ name: "rejection_reason", label: "Reason", type: "textarea", required: true }] },
  { label: "Cancel payment", tone: "error", description: "Reverses the leave payout. Cash and mobile money go back to the branch; the leave stays approved.", path: (row) => `/api/v1/leave-requests/${row.id}/cancel-payment/`, show: (row) => row.payment_status === "paid", fields: [{ name: "reason", label: "Why is this payment being cancelled?", type: "textarea", required: true }] },
      { payment: true, label: "Pay", path: (row) => `/api/v1/leave-requests/${row.id}/pay/`, show: (row) => row.approval_status === "approved" && row.payment_status !== "paid", fields: [{ name: "branch", label: "Branch", type: "searchable", endpoint: "/api/v1/branches/", labelKey: "name", required: true }, { name: "payment_method", label: "Method", type: "select", options: methods, required: true }, { name: "reference_number", label: "Reference" }] },
];
const leaveColumns = [{ key: "employee_name", label: "Employee" }, { key: "start_date", label: "Starts", date: true }, { key: "end_date", label: "Ends", date: true }, { key: "number_of_days", label: "Days" }, { key: "amount", label: "Amount", money: true }, { key: "approval_status", label: "Approval", badge: true }, { key: "payment_status", label: "Payment", badge: true }] as const;

const resources: WorkbenchResource[] = [
  {
    key: "leave", label: "Leave requests", endpoint: "/api/v1/leave-requests/", description: "Create leave requests and complete the approval and payment lifecycle.",
    columns: [...leaveColumns],
    fields: [{ name: "employee", label: "Employee", type: "searchable", endpoint: "/api/v1/auth/team/", labelKey: "display_name", required: true }, { name: "start_date", label: "Start date", type: "date", required: true }, { name: "end_date", label: "End date", type: "date", required: true }, { name: "reason", label: "Reason", type: "textarea", required: true }, { name: "amount", label: "Leave amount", type: "number" }, { name: "currency", label: "Currency", type: "select", options: currencies, defaultValue: "TZS" }, { name: "payment_method", label: "Preferred payment method", type: "select", options: methods }],
    actions: leaveActions, canDelete: true,
  },
  { key: "pending", label: "Pending approvals", endpoint: "/api/v1/leave-requests/pending-approvals/", description: "Role-scoped leave decisions waiting for your attention.", columns: [...leaveColumns], actions: leaveActions, canCreate: false, canEdit: false, canView: false },
  { key: "unpaid", label: "Approved unpaid", endpoint: "/api/v1/leave-requests/approved-unpaid/", description: "Approved leave awaiting disbursement.", columns: [...leaveColumns], actions: leaveActions, canCreate: false, canEdit: false, canView: false },
  { key: "mine", label: "My leave", endpoint: "/api/v1/leave-requests/mine/", description: "Your personal leave history and current request status.", columns: [...leaveColumns], canCreate: false, canEdit: false, canView: false },
  {
    key: "salary-batches", label: "Salary batches", endpoint: "/api/v1/salary-bulk-payment-batches/", description: "Read-only salary payment runs with a controlled cancellation action.",
    columns: [{ key: "reference_number", label: "Reference" }, { key: "currency", label: "Currency" }, { key: "total_charges", label: "Charges", money: true }, { key: "payment_method", label: "Method", badge: true }, { key: "created_at", label: "Processed", date: true }, { key: "cancelled_at", label: "Cancelled", date: true }], canCreate: false, canEdit: false,
    actions: [{ label: "Cancel batch", tone: "error", path: (row) => `/api/v1/salary-bulk-payment-batches/${row.id}/cancel/`, show: (row) => !row.cancelled_at, fields: [{ name: "reason", label: "Cancellation reason", type: "textarea", required: true }] }],
  },
  {
    key: "cash-batches", label: "Cash batches", endpoint: "/api/v1/bulk-payment-batches/", description: "Audit cash-request bulk payments and reverse a batch when permitted.",
    columns: [{ key: "reference_number", label: "Reference" }, { key: "currency", label: "Currency" }, { key: "total_charges", label: "Charges", money: true }, { key: "payment_method", label: "Method", badge: true }, { key: "created_at", label: "Processed", date: true }, { key: "cancelled_at", label: "Cancelled", date: true }], canCreate: false, canEdit: false,
    actions: [{ label: "Cancel batch", tone: "error", path: (row) => `/api/v1/bulk-payment-batches/${row.id}/cancel/`, show: (row) => !row.cancelled_at, fields: [{ name: "reason", label: "Cancellation reason", type: "textarea", required: true }] }],
  },
  { key: "deductions", label: "Deduction payments", endpoint: "/api/v1/deduction-payments/", description: "Immutable payments made against employee fines through salary deduction.", columns: [{ key: "employee", label: "Employee" }, { key: "fine", label: "Fine" }, { key: "salary", label: "Salary" }, { key: "amount", label: "Amount", money: true }, { key: "payment_date", label: "Paid", date: true }, { key: "description", label: "Description" }], canCreate: false, canEdit: false },
  { key: "loans", label: "Loan payments", endpoint: "/api/v1/loan-payments/", description: "Payment history and remaining audit trail for employee loans.", columns: [{ key: "loan", label: "Loan" }, { key: "amount", label: "Amount", money: true }, { key: "payment_date", label: "Payment date", date: true }, { key: "description", label: "Description" }, { key: "status", label: "Status", badge: true }], canCreate: false, canEdit: false },
  { key: "settlements", label: "Settlement ledger", endpoint: "/api/v1/settlement-ledger-entries/", description: "Provider deposits, withdrawals, credit purchases, repayments, and adjustments in one immutable ledger.", columns: [{ key: "provider_name", label: "Provider" }, { key: "entry_type", label: "Entry", badge: true }, { key: "medium", label: "Medium", badge: true }, { key: "amount_currency", label: "Amount", money: true }, { key: "balance_before", label: "Before" }, { key: "balance_after", label: "After" }, { key: "created_at", label: "Created", date: true }], canCreate: false, canEdit: false },
];

export default function PeopleFinancePage() {
  return <ApiWorkbench insights={[{ label: "My payroll profile", endpoint: "/api/v1/payroll-profiles/mine/", helper: "Your active salary and deduction configuration", value: (data) => data.employee_name ?? data.status ?? "Available" }]} title="People finance & leave" subtitle="Leave workflow, payment batches, and immutable employee settlement records." icon={<IconCalendar className="h-6 w-6" />} resources={resources} />;
}
