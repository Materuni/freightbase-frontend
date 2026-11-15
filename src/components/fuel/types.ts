/** A fuel order as /api/v1/fuel-orders/ returns it (apps/fuel/serializers/fuel_order.py). */
export type FuelOrderSource = "cargo" | "clearance" | "office";
export type FuelOrderStatus = "pending" | "approved" | "issued" | "rejected" | "cancelled";

export interface FuelOrderApprovalStep {
  id: string;
  level: number;
  approver_name: string | null;
  status: "approved" | "rejected";
  approved_liters: string | null;
  notes: string;
  decided_at: string;
}

export interface FuelOrderRow {
  id: string;
  order_number: string;
  order_source: FuelOrderSource;
  vehicle: string | null;
  vehicle_name: string | null;
  trip: string | null;
  trip_reference: string | null;
  truck_assignment: string | null;
  truck_unit: string | null;
  /** Every truck the fuel is for: the order's own, or each truck on the trip. */
  truck_plates: string[];
  driver_name: string | null;
  clearance_file: string | null;
  clearance_file_ref: string | null;
  client_name: string | null;
  office_asset: string | null;
  office_asset_name: string | null;
  office_asset_plate: string | null;
  provider: string;
  provider_name: string | null;
  provider_cash_balance: string | null;
  provider_amount_owed: string | null;
  station: string | null;
  station_name: string | null;
  liters_requested: string;
  liters_approved: string | null;
  liters_issued: string | null;
  currency: string;
  unit_price: string;
  total_cost: string;
  payment_type: "deposit" | "credit";
  order_status: FuelOrderStatus;
  requested_by_name: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  issued_by_name: string | null;
  issued_at: string | null;
  notes: string;
  reference_code: string;
  required_approval_levels: number;
  next_approval_level: number | null;
  approvals: FuelOrderApprovalStep[];
  can_approve: boolean;
  can_manage: boolean;
  created_at: string;
  updated_at: string;
}
