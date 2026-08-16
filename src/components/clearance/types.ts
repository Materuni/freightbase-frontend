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
  rejection_notes: string;
  created_at: string;
}

export interface ClearanceFileTransfer {
  id: string;
  transfer_type: string;
  description: string;
  from_user_email: string | null;
  to_user_email: string | null;
  from_department_name: string | null;
  to_department_name: string | null;
  created_at: string;
}

export interface ClearanceActionPermissions {
  can_accept_reject: boolean;
  can_transfer: boolean;
  can_submit_to_hod: boolean;
  can_update_status: boolean;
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
  file_number: string;
  client_name: string;
  file_type: string | null;
  file_type_name: string | null;
  clearance_sub_type_name: string | null;
  bl_number: string;
  priority: string;
  file_status: string;
  latest_clearance_status: string | null;
  file_reference_pad: string;
  file_reference_tansad: string;
  workflow_type: string | null;
  workflow_type_name: string | null;
  current_stage: string | null;
  current_stage_name: string | null;
  stage_due_at: string | null;
  assigned_to_email: string | null;
  transfers: ClearanceFileTransfer[];
  operational_status_events: ClearanceOperationalStatusEvent[];
  action_permissions: ClearanceActionPermissions;
  submit_hod_candidates: ClearanceHodCandidate[];
  transfer_candidates: ClearanceTransferCandidate[];
  routing_policy: ClearanceRoutingPolicy;
  status_department_type: string;
}

export interface ClearanceFile {
  id: string;
  file_number: string;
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
  current_stage_name: string | null;
  assigned_to_email: string | null;
  status: string;
  created_at: string;
}
