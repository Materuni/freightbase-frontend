export interface TeamMember {
  id: string;
  user_id: string;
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
  branch_id: string | null;
  branch_name: string | null;
  created_at: string;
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
