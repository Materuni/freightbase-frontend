export interface ClearanceStatusCatalogItem {
  id: string;
  name: string;
  department_type: string;
}

export interface ClearanceOperationalStatusEvent {
  id: string;
  status: string;
  status_name: string;
  changed_by_email: string | null;
  changed_by_name: string | null;
  rejection_notes: string;
  created_at: string;
}

export interface ClearanceFileTransfer {
  id: string;
  transfer_type: string;
  description: string;
  from_user_email: string | null;
  to_user_email: string | null;
  from_user_name: string | null;
  to_user_name: string | null;
  from_department_name: string | null;
  to_department_name: string | null;
  created_at: string;
}

export interface ClearanceCreationDocument {
  id: string;
  original_filename: string;
  file_url: string | null;
  file_size_display: string;
  uploaded_by_email: string | null;
  created_at: string;
}

export interface ClearanceActionPermissions {
  can_accept_reject: boolean;
  can_transfer: boolean;
  can_submit_to_hod: boolean;
  can_update_status: boolean;
  can_edit_file: boolean;
  /** Finance / owner / admin: record the agreed quote, agency fee, debt note and rate. */
  can_edit_financials: boolean;
  can_update_declaration_refs: boolean;
  can_upload_documents: boolean;
  pending_transfer_id: string | null;
  current_holder_id: string | null;
}

export interface ClearanceTransferCandidate {
  user_id: string;
  email: string;
  display_name: string;
  is_hod: boolean;
  department_id: string | null;
  department_name: string | null;
  department_category: string | null;
}

export interface ClearanceHodCandidate {
  user_id: string;
  email: string;
  display_name: string;
}

export interface ClearanceRoutingPolicy {
  skip_operations: boolean;
  next_lane_from_declaration: string;
}

export interface ClearanceFileDetail {
  id: string;
  /** Number within the year; show `file_ref` ("406/2026"), not this. */
  file_number: number;
  file_year: number;
  file_ref: string;
  client: string;
  client_name: string;
  description: string;
  file_type: string | null;
  file_type_name: string | null;
  clearance_sub_type: string | null;
  clearance_sub_type_name: string | null;
  bl_number: string;
  origin: string;
  destination: string;
  currency: string;
  priority: string;
  file_status: string;
  opened_date: string | null;
  vessel_arrived_on?: string | null;
  latest_clearance_status: string | null;
  file_reference_pad: string;
  file_reference_tansad: string;
  other_reference: string;
  sub_client: string;
  client_invoice_number: string;
  container_or_chasis: string;
  quotation_agreed: string;
  agency_fee: string;
  debt_note: string;
  dollar_rate: string | null;
  workflow_type: string | null;
  workflow_type_name: string | null;
  current_stage: string | null;
  current_stage_name: string | null;
  stage_due_at: string | null;
  assigned_to: string | null;
  assigned_to_email: string | null;
  assigned_to_name: string | null;
  transfers: ClearanceFileTransfer[];
  operational_status_events: ClearanceOperationalStatusEvent[];
  creation_documents: ClearanceCreationDocument[];
  action_permissions: ClearanceActionPermissions;
  submit_hod_candidates: ClearanceHodCandidate[];
  transfer_candidates: ClearanceTransferCandidate[];
  routing_policy: ClearanceRoutingPolicy;
  status_department_type: string;
  /** Audit: who opened / last changed the file (blank on files made before this was recorded). */
  created_by: string | null;
  created_by_name: string | null;
  updated_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClearanceFile {
  id: string;
  /** Number within the year; show `file_ref` ("406/2026"), not this. */
  file_number: number;
  file_year: number;
  file_ref: string;
  description: string;
  client: string;
  client_name: string;
  file_type: string | null;
  file_type_name: string | null;
  clearance_sub_type: string | null;
  clearance_sub_type_name: string | null;
  bl_number: string;
  priority: string;
  file_status: string;
  latest_clearance_status: string | null;
  opened_date: string | null;
  vessel_arrived_on?: string | null;
  current_stage_name: string | null;
  assigned_to_email: string | null;
  assigned_to_name: string | null;
  container_or_chasis: string;
  status: string;
  created_at: string;
}

export type TransferRouteMode =
  | ""
  | "declaration_staff"
  | "operations_hod"
  | "operations_staff"
  | "finance";
