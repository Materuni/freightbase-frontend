"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";

export default function BondAccounts() {
  return (
    <div>
      <div className="mb-4">
        <Link href="/bond" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Back to in-bond files</Link>
      </div>
      <ResourcePage
        title="Bond accounts" subtitle="Customs security/guarantee accounts (CB3/CB4/CB6/CB8)"
        endpoint="/api/v1/bond-accounts/"
        search={{ placeholder: "Search by account number…" }}
        quickFilters={[{ name: "bond_type", label: "Type", options: [
          { value: "CB3", label: "CB3" }, { value: "CB4", label: "CB4" }, { value: "CB6", label: "CB6" }, { value: "CB8", label: "CB8" }] }]}
        columns={[
          { key: "account_number", label: "Account number" },
          { key: "bond_type", label: "Type", badge: true },
          { key: "taxpayer_tin", label: "TIN" },
          { key: "valid_from", label: "Valid from" },
          { key: "valid_to", label: "Valid to" },
          { key: "guarantee_amount", label: "Guarantee", money: true },
          { key: "current_balance", label: "Balance", money: true },
        ]}
        formFields={[
          { name: "account_number", label: "Account number", required: true },
          { name: "bond_type", label: "Bond type", type: "select", required: true, options: [
            { value: "CB3", label: "CB3" }, { value: "CB4", label: "CB4" },
            { value: "CB6", label: "CB6" }, { value: "CB8", label: "CB8" },
          ] },
          { name: "taxpayer_tin", label: "Taxpayer TIN" },
          { name: "valid_from", label: "Valid from", type: "date", required: true },
          { name: "valid_to", label: "Valid to", type: "date", required: true },
          { name: "guarantee_amount", label: "Guarantee amount", type: "number" },
        ]}
      />
    </div>
  );
}
