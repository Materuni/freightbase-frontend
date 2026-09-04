"use client";
import { useState } from "react";
import { AppFrame, MockTable, StatTile, StatusChip } from "./ui";

/**
 * The "Your entire operation. Live." showcase (doc §11).
 *
 * These are illustrative representations of screens that exist in the product
 * (/trips, /vehicles, /clearance, /invoices), not live data and not verified
 * customer figures. Every column and status shown here maps to something the
 * app actually models. No GPS/map view is depicted, because the product does
 * not have one (doc §31.6).
 */

const TABS = [
  {
    key: "operations",
    label: "Operations",
    path: "/trips",
    stats: [
      { value: "18", label: "Active trips" },
      { value: "6", label: "Jobs waiting" },
      { value: "24", label: "Completed this week" },
      { value: "3", label: "Delayed", tone: "accent" as const },
    ],
    head: ["Trip", "Route", "Vehicle", "Driver", "Status"],
    rows: [
      ["TRP-1042", "Dar es Salaam → Lusaka", "T 843 ABC", "J. Mwakalinga", <StatusChip key="a">In transit</StatusChip>],
      ["TRP-1041", "Dar es Salaam → Kigali", "T 219 DFG", "S. Ndege", <StatusChip key="b">In transit</StatusChip>],
      ["TRP-1039", "Dar es Salaam → Dodoma", "T 507 KLM", "A. Mushi", <StatusChip key="c" tone="warn">Loading</StatusChip>],
      ["TRP-1036", "Dar es Salaam → Kampala", "T 118 QRS", "P. Kimaro", <StatusChip key="d" tone="good">Delivered</StatusChip>],
      ["TRP-1034", "Dar es Salaam → Nairobi", "T 902 XYZ", "Not assigned", <StatusChip key="e" tone="idle">Unassigned</StatusChip>],
    ],
  },
  {
    key: "fleet",
    label: "Fleet",
    path: "/vehicles",
    stats: [
      { value: "7", label: "Available" },
      { value: "9", label: "On trip" },
      { value: "4", label: "In maintenance", tone: "accent" as const },
      { value: "TZS 13.2M", label: "Fuel this month" },
    ],
    head: ["Vehicle", "Type", "Assigned driver", "Last fuel order", "Status"],
    rows: [
      ["T 843 ABC", "Prime mover", "J. Mwakalinga", "412 L · 4 Aug", <StatusChip key="a">On trip</StatusChip>],
      ["T 219 DFG", "Prime mover", "S. Ndege", "388 L · 3 Aug", <StatusChip key="b">On trip</StatusChip>],
      ["T 507 KLM", "Tipper", "A. Mushi", "220 L · 6 Aug", <StatusChip key="c" tone="good">Available</StatusChip>],
      ["T 118 QRS", "Prime mover", "P. Kimaro", "455 L · 1 Aug", <StatusChip key="d" tone="warn">Maintenance</StatusChip>],
      ["T 902 XYZ", "Flatbed", "Not assigned", "196 L · 30 Jul", <StatusChip key="e" tone="good">Available</StatusChip>],
    ],
  },
  {
    key: "clearance",
    label: "Clearance",
    path: "/clearance",
    stats: [
      { value: "12", label: "Open files" },
      { value: "5", label: "In customs review" },
      { value: "3", label: "Awaiting documents", tone: "accent" as const },
      { value: "31", label: "Cleared this month" },
    ],
    head: ["File", "Client", "Type", "Owner", "Stage"],
    rows: [
      ["SH-0421", "Coastal Traders Ltd", "Import", "R. Massawe", <StatusChip key="a">Customs review</StatusChip>],
      ["SH-0419", "Highland Agro", "Transit", "R. Massawe", <StatusChip key="b" tone="warn">Awaiting docs</StatusChip>],
      ["SH-0417", "Lake Minerals", "Export", "F. Chuwa", <StatusChip key="c">Assessment</StatusChip>],
      ["SH-0414", "Coastal Traders Ltd", "Bond", "F. Chuwa", <StatusChip key="d" tone="late">Overdue</StatusChip>],
      ["SH-0408", "Northern Foods", "Import", "R. Massawe", <StatusChip key="e" tone="good">Cleared</StatusChip>],
    ],
  },
  {
    key: "cash",
    label: "Cash Management",
    path: "/cash",
    stats: [
      { value: "12", label: "Awaiting approval", tone: "accent" as const },
      { value: "TZS 9.4M", label: "Approved" },
      { value: "TZS 6.8M", label: "Paid" },
      { value: "4", label: "Branch deposits" },
    ],
    head: ["Request", "Purpose", "Branch", "Amount", "Status"],
    rows: [
      ["CR-1084", "Port charges", "Dar es Salaam", "TZS 1,850,000", <StatusChip key="a">Awaiting approval</StatusChip>],
      ["CR-1081", "Driver advance", "Arusha", "TZS 420,000", <StatusChip key="b" tone="good">Paid</StatusChip>],
      ["CR-1078", "Customs processing", "Dar es Salaam", "TZS 2,600,000", <StatusChip key="c" tone="warn">Approved</StatusChip>],
      ["CR-1074", "Container deposit", "Mwanza", "TZS 950,000", <StatusChip key="d" tone="good">Deposited</StatusChip>],
      ["CR-1069", "Trip expenses", "Dodoma", "TZS 780,000", <StatusChip key="e" tone="idle">Draft</StatusChip>],
    ],
  },
  {
    key: "finance",
    label: "Finance",
    path: "/invoices",
    stats: [
      { value: "TZS 42.8M", label: "Invoiced" },
      { value: "TZS 18.3M", label: "Outstanding" },
      { value: "TZS 8.6M", label: "Overdue", tone: "accent" as const },
      { value: "TZS 24.5M", label: "Collected" },
    ],
    head: ["Invoice", "Client", "Amount", "Age", "Status"],
    rows: [
      ["INV-2318", "Coastal Traders Ltd", "TZS 6,400,000", "4 days", <StatusChip key="a" tone="good">Paid</StatusChip>],
      ["INV-2314", "Highland Agro", "TZS 3,150,000", "22 days", <StatusChip key="b">Sent</StatusChip>],
      ["INV-2309", "Lake Minerals", "TZS 4,820,000", "38 days", <StatusChip key="c" tone="warn">Partially paid</StatusChip>],
      ["INV-2301", "Northern Foods", "TZS 2,760,000", "61 days", <StatusChip key="d" tone="late">Overdue</StatusChip>],
      ["INV-2296", "Coastal Traders Ltd", "TZS 1,190,000", "74 days", <StatusChip key="e" tone="late">Overdue</StatusChip>],
    ],
  },
] as const;

export function LiveOperations() {
  const [active, setActive] = useState(0);
  const tab = TABS[active];

  return (
    <div>
      <div
        className="mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/5 p-1.5"
        role="tablist"
        aria-label="Product views"
      >
        {TABS.map((t, i) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition ${
              i === active ? "bg-white text-brand-700 shadow-sm" : "text-ondark/75 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AppFrame label={`shehena.co.tz${tab.path}`} className="mt-10">
        <div className="grid grid-cols-2 gap-3 border-b border-ink-100 bg-ink-50/50 p-4 lg:grid-cols-4">
          {tab.stats.map((s) => (
            <StatTile key={s.label} value={s.value} label={s.label} tone={"tone" in s ? s.tone : "default"} />
          ))}
        </div>
        <MockTable head={[...tab.head]} rows={tab.rows.map((r) => [...r])} />
      </AppFrame>

      <p className="mt-5 text-center text-xs text-ondark/70">
        Illustrative view of the {tab.label.toLowerCase()} screens. Sample records, not customer data.
      </p>
    </div>
  );
}
