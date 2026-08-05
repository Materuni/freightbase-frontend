"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";

export default function CashLookups() {
  return (
    <div className="space-y-8">
      <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:underline">← Cash requests</Link>

      <ResourcePage
        title="Request categories" subtitle="e.g. Fuel, Tolls, Office supplies"
        endpoint="/api/v1/cash-categories/"
        columns={[{ key: "name", label: "Name" }, { key: "description", label: "Description" }]}
        formFields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description" }]}
      />

      <ResourcePage
        title="Service providers" subtitle="Workshops, vendors, fundi you pay out to"
        endpoint="/api/v1/cash-service-providers/"
        columns={[{ key: "name", label: "Name" }, { key: "description", label: "Description" }]}
        formFields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description" }]}
      />

      <ResourcePage
        title="Shipping lines" subtitle="Master list for container deposits"
        endpoint="/api/v1/shipping-lines/"
        columns={[{ key: "name", label: "Name" }]}
        formFields={[{ name: "name", label: "Name", required: true }]}
      />
    </div>
  );
}
