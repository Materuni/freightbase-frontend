"use client";
import { useSearchParams } from "next/navigation";
import { ResourcePage } from "@/components/ResourcePage";
import { DetailTabs } from "@/components/DetailTabs";
import { IconLayers } from "@/components/icons";
import { CashSettingsForm } from "@/components/cash/CashSettingsForm";
import { formatCashCategoryLabel } from "@/lib/textFormatting";
import { usePermissions } from "@/lib/permissions";
import { WorkspaceSettingsForm } from "@/components/WorkspaceSettingsForm";
import { NumberingSettingsForm } from "@/components/NumberingSettingsForm";
import { ExchangeRateSettingsForm } from "@/components/ExchangeRateSettingsForm";

export default function CashSettingsPage() {
  const canManageLookups = usePermissions((s) => s.isOwnerOrHOD);
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") ?? undefined;

  return (
    <div>
      <h1 className="flex items-center gap-2 text-2xl font-bold text-ink-900">
        <span className="text-brand-500"><IconLayers /></span> Workspace settings
      </h1>
      <p className="mb-6 text-sm text-ink-500">Workspace identity, approval workflow, exchange rate, document numbering, and shared operational lookups.</p>

      <DetailTabs
        defaultTab={tab}
        tabs={[
          {
            key: "workspace",
            label: "Workspace",
            content: <WorkspaceSettingsForm />,
          },
          {
            key: "workflow",
            label: "Workflow",
            content: <CashSettingsForm />,
          },
          {
            key: "exchange-rate",
            label: "Exchange rate",
            content: <ExchangeRateSettingsForm />,
          },
          {
            key: "numbering",
            label: "Numbering",
            content: <NumberingSettingsForm />,
          },
          {
            key: "categories",
            label: "Request categories",
            content: (
              <ResourcePage
                title="Request categories" subtitle="e.g. Fuel, Tolls, Office supplies"
                endpoint="/api/v1/cash-categories/"
                columns={[{ key: "name", label: "Name", render: (r) => formatCashCategoryLabel(r.name) || r.name }, { key: "description", label: "Description" }]}
                formFields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description" }]}
                canCreate={canManageLookups}
                canEdit={canManageLookups}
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
                canCreate={canManageLookups}
                canEdit={canManageLookups}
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
