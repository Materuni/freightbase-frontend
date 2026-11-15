import { IconBuilding, IconFile, IconLayers } from "@/components/icons";

/**
 * One icon per kind of record, as the Trips and Clearance lists show them
 * (NumberedCell): trips use the layers icon, clearance files the file icon,
 * on the brand tile. Fuel orders and the billing pages use the same ones so
 * a trip or a file looks the same wherever it appears.
 */
export const RECORD_TILE = "bg-brand-50 text-brand-600";

export const RECORD_KINDS = {
  trip: { label: "Trip", Icon: IconLayers, tile: RECORD_TILE },
  clearance: { label: "Clearance file", Icon: IconFile, tile: RECORD_TILE },
  office: { label: "Office vehicles / generators", Icon: IconBuilding, tile: "bg-ink-100 text-ink-600" },
} as const;
