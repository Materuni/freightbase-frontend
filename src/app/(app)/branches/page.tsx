"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { usePermissions } from "@/lib/permissions";
import { IconBuilding } from "@/components/icons";

const money = (v: any) => Number(v ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function Branches() {
  // Matches backend can_view_all_branch_balances() exactly: Owner/Admin/HOD/
  // Finance see every branch; everyone else sees only what they're
  // explicitly authorized on (branches.accessible/).
  const canViewAll = usePermissions((s) => s.isOwnerOrAdmin || s.isHOD || s.isFinance);
  // Matches backend IsOwnerOrHOD exactly — narrower than canViewAll, since
  // Finance-archetype-only members can see every branch but not create one.
  const canCreate = usePermissions((s) => s.isOwnerOrHOD);

  return (
    <ResourcePage
      title="Branches" subtitle="Offices holding cash across your workspace"
      endpoint={canViewAll ? "/api/v1/branches/" : "/api/v1/branches/accessible/"}
      icon={<IconBuilding className="h-5 w-5" />}
      canCreate={canCreate}
      columns={[
        { key: "name", label: "Branch", render: (r) => (
          <Link href={`/branches/${r.id}`} className="font-semibold text-brand-600 hover:underline">{r.name}</Link>
        ) },
        { key: "branch_code", label: "Code" },
        { key: "country", label: "Country" },
        { key: "balance_tzs", label: "TZS", render: (r) => <span className="font-medium">{money(r.balance_tzs)}</span> },
        { key: "balance_usd", label: "USD", render: (r) => <span className="font-medium">{money(r.balance_usd)}</span> },
        { key: "balance_kwacha", label: "ZMW", render: (r) => <span className="font-medium">{money(r.balance_kwacha)}</span> },
        { key: "status", label: "Status", badge: true },
      ]}
      formFields={[
        { name: "name", label: "Branch name", required: true },
        { name: "branch_code", label: "Branch code", required: true },
        { name: "country", label: "Country", type: "select", options: [
          { value: "TZ", label: "Tanzania" }, { value: "ZM", label: "Zambia" }] },
        { name: "email", label: "Email" },
        { name: "phone", label: "Phone" },
      ]}
    />
  );
}
