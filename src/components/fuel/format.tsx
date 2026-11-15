import type { ReactNode } from "react";
import { RECORD_KINDS } from "@/components/recordKinds";
import { formatClientName } from "@/lib/textFormatting";
import type { FuelOrderRow, FuelOrderSource } from "./types";

/** The three kinds of fuel order (Thosmamis' "Order type"), with Shehena's
 *  own icons for what each is for: the trip (layers) and clearance file (file)
 *  icons from the Trips and Clearance lists, a building for office use. */
export const ORDER_TYPES: Record<FuelOrderSource, { label: string; short: string; help: string; tone: string; icon: ReactNode }> = {
  cargo: {
    label: "Cargo trip",
    short: "Trip",
    help: "Fuel for a truck on a trip.",
    tone: RECORD_KINDS.trip.tile,
    icon: <RECORD_KINDS.trip.Icon />,
  },
  clearance: {
    label: "Clearance file",
    short: "Clearance",
    help: "Fuel for IT trucks driven out for a clearance file.",
    tone: RECORD_KINDS.clearance.tile,
    icon: <RECORD_KINDS.clearance.Icon />,
  },
  office: {
    label: "Office vehicles / generators",
    short: "Office",
    help: "Fuel for the company's own cars and generators.",
    tone: RECORD_KINDS.office.tile,
    icon: <RECORD_KINDS.office.Icon />,
  },
};

export const ORDER_TYPE_OPTIONS = (Object.keys(ORDER_TYPES) as FuelOrderSource[]).map((value) => ({
  value,
  label: ORDER_TYPES[value].label,
}));

/** What an order is for, in the shape the Trips and Clearance lists use:
 *  the trip or file number on top, the client (or office asset) beneath. */
export function fuelPurpose(o: FuelOrderRow): { ref: string; sub: string; href: string | null } {
  if (o.order_source === "clearance" || o.clearance_file) {
    return {
      ref: o.clearance_file_ref || "Clearance",
      sub: formatClientName(o.client_name) || "",
      href: o.clearance_file ? `/clearance/${o.clearance_file}` : null,
    };
  }
  if (o.order_source === "office") {
    return {
      ref: o.office_asset_name || "Office",
      sub: o.office_asset_plate || "",
      href: null,
    };
  }
  return {
    ref: o.trip_reference || "Cargo",
    sub: formatClientName(o.client_name) || "",
    href: o.trip ? `/trips/${o.trip}` : null,
  };
}

const num = (v: string | number | null | undefined) => {
  const n = parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : 0;
};

/** The litres that count right now: issued once issued, approved once approved, else requested. */
export function currentLiters(o: Pick<FuelOrderRow, "liters_issued" | "liters_approved" | "liters_requested">) {
  return num(o.liters_issued ?? o.liters_approved ?? o.liters_requested);
}

export function litres(v: string | number | null | undefined) {
  return `${num(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} L`;
}

export function fuelMoney(v: string | number | null | undefined, currency = "TZS") {
  const n = num(v);
  const decimals = currency === "USD" ? 2 : 0;
  return `${currency} ${n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export const fuelNum = num;

export const PAYMENT_TYPE_LABEL: Record<string, string> = { deposit: "From deposit", credit: "On credit" };

/** Status words and colours as on Thosmamis: a plain pill, no dot, and an
 *  issued order reads "Paid" -- the fuel is taken and the provider charged.
 *  Used wherever a fuel order's status shows (fuel, trips, clearance, vehicles). */
export const STATUS_STYLE: Record<string, [string, string]> = {
  pending: ["Pending", "bg-warning-100 text-warning-700"],
  // Older orders were saved as "requested" before it became "pending".
  requested: ["Pending", "bg-warning-100 text-warning-700"],
  approved: ["Approved", "bg-blue-100 text-blue-700"],
  issued: ["Paid", "bg-success-100 text-success-700"],
  rejected: ["Rejected", "bg-error-100 text-error-700"],
  cancelled: ["Cancelled", "bg-error-100 text-error-700"],
};

export function FuelStatusPill({ status }: { status: string }) {
  const [word, tone] = STATUS_STYLE[status] ?? [status, "bg-ink-100 text-ink-700"];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${tone}`}>{word}</span>;
}
