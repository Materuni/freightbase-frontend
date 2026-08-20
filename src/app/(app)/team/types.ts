export interface DepartmentAssignmentSeat {
  department_id: string;
  department_name: string;
  department_category: string;
  seat: "staff" | "head";
  is_home: boolean;
  can_pay: boolean;
}

export interface TeamMember {
  id: string;
  user_id: string | null;
  email: string;
  display_name: string;
  role: "owner" | "admin" | "staff" | "viewer";
  archetype: "none" | "hod" | "finance" | "cashier";
  status: string;
  department_id: string | null;
  department_name: string | null;
  department_category: string | null;
  job_category_id: string | null;
  job_category_name: string | null;
  home_department_id: string | null;
  home_seat: "staff" | "head" | null;
  can_pay: boolean;
  assignments: DepartmentAssignmentSeat[];
  branch_id: string | null;
  branch_name: string | null;
  created_at: string;
  invite_code?: string | null;
  expires_at?: string | null;
}

export interface Choice { value: string; label: string }

export interface Department {
  id: string;
  name: string;
  code: string;
  category: string;
  description: string;
  employee_count: number | null;
  status: string;
}

export interface JobCategory {
  id: string;
  name: string;
  department: string;
  department_name: string;
  description: string;
  can_process_payments: boolean;
  status: string;
}

export const DEPARTMENT_CATEGORIES: Choice[] = [
  { value: "operations", label: "Operations" },
  { value: "finance", label: "Finance" },
  { value: "declaration", label: "Declaration" },
  { value: "transport", label: "Transport" },
  { value: "administration", label: "Administration" },
  { value: "human_resources", label: "Human Resources" },
  { value: "bonding", label: "Bonding" },
  { value: "other", label: "Other" },
];
