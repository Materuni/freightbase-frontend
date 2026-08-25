export type Currency = "TZS" | "USD" | "ZMW";
export type PaymentMethod = "cash" | "bank" | "cheque" | "mobile";

export interface Salary {
  id: string;
  employee: string;
  employee_name: string;
  month: number;
  month_display: string;
  year: number;
  base_salary: string;
  deductions: string;
  bonuses: string;
  total_amount: string;
  currency: Currency;
  approval_status: "pending" | "approved" | "rejected";
  approved_by: string | null;
  approved_at: string | null;
  approval_notes: string;
  payment_status: "not_paid" | "paid";
  payment_method: PaymentMethod;
  paid_by: string | null;
  paid_at: string | null;
  branch: string | null;
  transaction_charges: string;
  reference_number: string;
  payment_notes: string;
  bulk_payment_batch: string | null;
  can_approve?: boolean;
  can_reject?: boolean;
  can_pay?: boolean;
  can_cancel_payment?: boolean;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface LoanApproveAt {
  guarantor: boolean;
  hod: boolean;
  accountant: boolean;
  management: boolean;
}

export interface LoanPayment {
  id: string;
  loan: string;
  amount: string;
  payment_date: string;
  description: string;
  status: string;
  created_at: string;
}

export interface Loan {
  id: string;
  employee: string;
  employee_name: string;
  amount: string;
  currency: Currency;
  start_date: string;
  loan_term_months: number;
  end_date: string | null;
  description: string;
  guarantor: string | null;
  guarantor_name: string | null;
  guarantor_approval_status: "pending" | "approved" | "rejected";
  guarantor_comment: string;
  hod_approval_status: "pending" | "approved" | "rejected";
  hod_comment: string;
  accountant_approval_status: "pending" | "approved" | "rejected";
  accountant_comment: string;
  final_approval_status: "pending" | "final_approval" | "rejected";
  management_comment: string;
  payment_status: "not_paid" | "paid";
  payment_method: PaymentMethod;
  repayment_status: "not_paid" | "partially_paid" | "paid";
  remaining_balance: string;
  monthly_payment: string;
  can_approve_at?: LoanApproveAt;
  can_pay?: boolean;
  status: string;
  created_at: string;
}

export interface Fine {
  id: string;
  employee: string;
  employee_name: string;
  amount: string;
  currency: Currency;
  start_date: string;
  fine_term_months: number;
  end_date: string | null;
  description: string;
  payment_status: "not_paid" | "partially_paid" | "paid";
  deduction_status: "active" | "paused" | "cancelled";
  remaining_balance: string;
  monthly_payment: string;
  status: string;
  created_at: string;
}

export interface Advance {
  id: string;
  employee: string;
  employee_name: string;
  amount: string;
  currency: Currency;
  request_date: string;
  description: string;
  approval_status: "pending" | "approved" | "rejected";
  approval_comment: string;
  payment_status: "not_paid" | "paid";
  payment_method: PaymentMethod;
  is_deducted: boolean;
  status: string;
  created_at: string;
}

export interface PayrollProfile {
  id: string;
  employee: string;
  employee_name: string;
  employee_email: string;
  base_salary: string;
  currency: Currency;
  payment_method: PaymentMethod;
  account_number: string;
  status: string;
}

export interface EomEmployee {
  employee: {
    id: string;
    full_name: string;
    email: string;
    department: string | null;
    payment_method: PaymentMethod;
    account_number: string | null;
  };
  base_salary: string;
  deductions: string;
  bonuses: string;
  net_salary: string;
  currency: Currency;
  loan_deductions: {
    loan_id: string;
    loan_amount: string;
    monthly_payment: string;
    remaining_balance: string;
    deduction_amount: string;
    currency: string;
  }[];
}

export interface EomPayload {
  month: number;
  year: number;
  summary: {
    total_employees: number;
    total_base_salary: string;
    total_deductions: string;
    total_bonuses: string;
    total_net_salary: string;
    currency: string;
    currencies: string[];
    by_currency: Record<string, {
      total_employees: number;
      total_base_salary: string;
      total_deductions: string;
      total_bonuses: string;
      total_net_salary: string;
      currency: string;
    }>;
  };
  employees: EomEmployee[];
}

export interface TeamMemberOption {
  id: string;
  user_id: string | null;
  email: string;
  display_name: string;
}
