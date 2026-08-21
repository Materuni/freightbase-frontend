import type { Trip } from "./types";

export function directionLabel(value: string | null | undefined) {
  if (!value) return "—";
  const map: Record<string, string> = {
    go: "Go",
    return: "Return",
    import: "Go",
    export: "Return",
    domestic: "Go",
  };
  return map[value] ?? value.replace(/_/g, " ");
}

export function quotationModeLabel(value: string | null | undefined) {
  if (!value) return "—";
  const map: Record<string, string> = { manual: "Manual", auto: "Auto" };
  return map[value] ?? value.replace(/_/g, " ");
}

export function cargoTypeLabel(value: string | null | undefined) {
  if (!value) return "—";
  const map: Record<string, string> = { loose: "Loose cargo", container: "Container" };
  return map[value] ?? value.replace(/_/g, " ");
}

export function expenseCategoryLabel(value: string | null | undefined) {
  if (!value) return "—";
  const map: Record<string, string> = {
    fuel: "Fuel",
    toll: "Tolls & road charges",
    allowance: "Driver allowance",
    maintenance: "Maintenance & repairs",
    lodging: "Accommodation",
    clearance: "Border & clearance",
    misc: "Miscellaneous",
  };
  return map[value] ?? value.replace(/_/g, " ");
}

export function truckUnitLabel(row: {
  vehiclePlate?: string;
  vehicleLabel?: string;
  trailerPlate?: string;
  trailerLabel?: string;
}): string {
  const horse = row.vehiclePlate || row.vehicleLabel;
  const trailer = row.trailerPlate || row.trailerLabel;
  if (horse && trailer) return `${horse} + ${trailer}`;
  return horse || "—";
}

export function containerTypeLabel(value: string | null | undefined) {
  if (!value) return "—";
  const map: Record<string, string> = {
    "20ft": "20ft",
    "40ft": "40ft",
    "20ft_hc": "20ft High Cube",
    "40ft_hc": "40ft High Cube",
  };
  return map[value] ?? value.replace(/_/g, " ");
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return value;
  }
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return value;
  }
}

export function paymentTypeLabel(value: string) {
  const map: Record<string, string> = {
    advance: "Advance",
    partial: "Partial",
    final: "Final",
    adjustment: "Adjustment",
  };
  return map[value] ?? value.replace(/_/g, " ");
}

export function chargeTypeLabel(value: string) {
  const map: Record<string, string> = {
    detention: "Detention",
    demurrage: "Demurrage",
    border_delay: "Border delay",
    storage: "Storage",
    other: "Other",
  };
  return map[value] ?? value.replace(/_/g, " ");
}

/** Valid next lifecycle actions for a trip status — mirrors backend trip_lifecycle.py. */
export function lifecycleActions(trip: Trip): Array<"start" | "deliver" | "return" | "complete" | "cancel"> {
  switch (trip.trip_status) {
    case "planned":
      return ["start", "cancel"];
    case "in_transit":
      return ["deliver", "cancel"];
    case "delivered":
      return ["return", "complete", "cancel"];
    case "returning":
      return ["complete", "cancel"];
    default:
      return [];
  }
}

export function lifecycleActionLabel(action: ReturnType<typeof lifecycleActions>[number]) {
  const map = {
    start: "Start trip",
    deliver: "Mark delivered",
    return: "Mark returning",
    complete: "Complete trip",
    cancel: "Cancel trip",
  };
  return map[action];
}
