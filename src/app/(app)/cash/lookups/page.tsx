"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";
import { DetailTabs } from "@/components/DetailTabs";
import { IconLayers } from "@/components/icons";
import { CashSettingsForm } from "@/components/cash/CashSettingsForm";

export default function CashLookups() {
  return (
    <div>
      <Link href="/cash" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Cash requests</Link>
      <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconLayers /></span> Cash settings
      </h1>
      <p className="mb-6 text-sm text-ink-500">Approval workflow, who can pay, and shared lists used on every request.</p>

      <DetailTabs
        tabs={[
          {
            key: "workflow",
            label: "Workflow",
            content: <CashSettingsForm />,
          },
          {
            key: "categories",
            label: "Request categories",
            content: (
              <ResourcePage
                title="Request categories" subtitle="e.g. Fuel, Tolls, Office supplies"
                endpoint="/api/v1/cash-categories/"
                columns={[{ key: "name", label: "Name" }, { key: "description", label: "Description" }]}
                formFields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description" }]}
              />
            ),
          },
          {
            key: "providers",
            label: "Service providers",
            content: (
              <ResourcePage
                title="Service providers" subtitle="Workshops, vendors, fundi you pay out to"
                endpoint="/api/v1/cash-service-providers/"
                columns={[{ key: "name", label: "Name" }, { key: "description", label: "Description" }]}
                formFields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description" }]}
              />
            ),
          },
          {
            key: "shipping-lines",
            label: "Shipping lines",
            content: (
              <ResourcePage
                title="Shipping lines" subtitle="Master list for container deposits"
                endpoint="/api/v1/shipping-lines/"
                columns={[{ key: "name", label: "Name" }]}
                formFields={[{ name: "name", label: "Name", required: true }]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
