export interface Trip {
  id: string;
  /** Number within the year, as shown: "001/2026". */
  reference: string;
  trip_number: number;
  trip_year: number;
  client: string;
  client_name: string;
  vehicle: string | null;
  vehicle_name: string | null;
  driver: string | null;
  driver_name: string | null;
  truck_count?: number;
  /** Plate of each truck on the trip (with its trailer). */
  truck_names?: string[];
  origin: string;
  destination: string;
  direction: string;
  departure_date: string | null;
  expected_return_date: string | null;
  actual_return_date: string | null;
  trip_status: string;
  quotation_amount: string;
  currency: string;
  quotation_mode: string;
  total_quotation: string | null;
  advance_payment_percentage: string | null;
  fx_rates: Record<string, number> | null;
  fx_rates_updated_at: string | null;
  fx_rates_updated_by: string | null;
  fx_rates_updated_by_name: string | null;
  description: string;
  cancellation_reason: string;
  special_instructions: string;
  /** Audit: who created / last changed the trip (blank on trips made before this was recorded). */
  created_by_name: string | null;
  updated_by_name: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TruckAssignment {
  id: string;
  trip: string;
  vehicle: string;
  vehicle_name: string;
  vehicle_plate: string;
  trailer: string | null;
  trailer_name: string | null;
  trailer_plate: string | null;
  truck_unit_display: string;
  driver: string;
  driver_name: string;
  assignment_status: string;
  quotation_amount: string;
  cargo_type: string;
  cargo_weight: string | null;
  rate_per_tonne: string | null;
  cargo_description: string;
  container_type: string;
  container_number: string;
  special_instructions: string;
  departure_time: string | null;
  arrival_time: string | null;
  return_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripPayment {
  id: string;
  trip: string;
  trip_reference: string | null;
  payment_type: string;
  amount: string;
  currency: string;
  payment_status: string;
  payment_date: string;
  received_date: string | null;
  payment_method: string;
  reference_number: string;
  notes: string;
  confirmed_by: string | null;
  confirmed_at: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TripAdditionalCharge {
  id: string;
  trip: string;
  trip_reference: string | null;
  truck_assignment: string | null;
  charge_type: string;
  description: string;
  notes: string;
  period_start_date: string | null;
  period_end_date: string | null;
  amount: string;
  currency: string;
  additional_truck_assignment_ids: string[];
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TransportationExpense {
  id: string;
  trip: string;
  trip_reference: string | null;
  assignment: string | null;
  cash_request: string | null;
  cash_request_number: string | null;
  category: string | null;
  request_category: string | null;
  operational_status: string;
  payment_status: string | null;
  amount_requested: string;
  amount_approved: string | null;
  amount_paid: string | null;
  currency: string;
  incurred_at: string | null;
  description: string;
  requested_by_name: string | null;
  truck_plate: string | null;
  truck_unit_display: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface FuelSummary {
  trip_id: string;
  trip_reference: string;
  total_from_orders_liters: string;
  total_from_balance_liters: string;
  total_total_issued_liters: string;
  total_consumed_liters: string;
  total_remaining_for_trip_liters: string;
  total_truck_current_liters: string;
  assignments: FuelSummaryAssignment[];
}

export interface FuelSummaryAssignment {
  assignment_id: string;
  vehicle_plate: string;
  driver_name: string;
  from_orders_liters: string;
  from_balance_liters: string;
  total_issued_liters: string;
  consumed_liters: string;
  remaining_for_trip_liters: string;
  truck_current_liters: string;
}

export interface FuelOrder {
  id: string;
  order_number: string;
  liters_issued: string;
  liters_requested?: string | null;
  total_cost: string;
  order_status: string;
  provider_name?: string | null;
  requested_by_name?: string | null;
  vehicle_name?: string | null;
  currency?: string;
  created_at?: string;
}

export interface FuelConsumptionCheckpoint {
  id: string;
  truck_assignment: string;
  vehicle_plate: string;
  fuel_checkpoint?: string;
  from_location_name: string;
  to_location_name: string;
  from_odometer_reading: string | null;
  to_odometer_reading: string | null;
  fuel_ratio_override: string | null;
  effective_fuel_ratio: string | null;
  total_distance: string | null;
  fuel_consumed_liters: string | null;
  before_fuel_liters: string | null;
  after_fuel_liters: string | null;
  checkpoint_date: string | null;
  notes: string;
}

export interface FuelCheckpointSegment {
  id: string;
  from_location_name: string;
  to_location_name: string;
  truck_type: string;
  fuel_ratio: string;
  distance_km: string | null;
}

export interface DraftAssignment {
  tempId: string;
  vehicle: string;
  vehicleLabel: string;
  vehiclePlate: string;
  trailer: string;
  trailerLabel: string;
  trailerPlate: string;
  driver: string;
  driverLabel: string;
  driverLocked?: boolean;
  quotation_amount: string;
  displayAmount: string;
  cargo_type: "loose" | "container";
  cargo_weight: string;
  rate_per_tonne: string;
  displayRate: string;
  cargo_description: string;
  container_type: string;
  container_number: string;
  special_instructions: string;
}

export interface TripFinancialSummary {
  currency: string;
  quotation_amount: string;
  advance_payment_percentage: string | null;
  additional_charges_total: string;
  total_billable: string;
  payments_received: string;
  outstanding: string;
  payment_progress_percent: number;
  fuel_cost: string;
  expenses_requested: string;
  expenses_approved: string;
  expenses_paid: string;
  cash_flow: {
    requested: string;
    approved: string;
    paid: string;
    outstanding: string;
    count: number;
  };
  estimated_profit: string;
  margin_percent: number;
  multi_currency_note: string | null;
  per_assignment: {
    assignment_id: string;
    truck_unit: string;
    driver_name: string;
    quotation_amount: string;
    expenses_paid: string;
    estimated_profit: string;
    margin_percent: number;
  }[];
}
