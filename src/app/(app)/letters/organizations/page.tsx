"use client";
import Link from "next/link";
import { ResourcePage } from "@/components/ResourcePage";

export default function LetterOrganizations() {
  return (
    <div className="space-y-8">
      <Link href="/letters" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Letters</Link>

      <ResourcePage
        title="Organizations" subtitle="Who official letters get sent to — revenue authorities, agencies, etc."
        endpoint="/api/v1/letter-organizations/"
        columns={[
          { key: "name", label: "Name" }, { key: "prefix", label: "Prefix" },
          { key: "country", label: "Country" }, { key: "email", label: "Email" },
        ]}
        formFields={[
          { name: "name", label: "Name", required: true },
          { name: "prefix", label: "Prefix (e.g. TRA)" },
          { name: "country", label: "Country", type: "select", options: [
            { value: "TZ", label: "Tanzania" }, { value: "ZM", label: "Zambia" }] },
          { name: "email", label: "Email" },
          { name: "phone", label: "Phone" },
        ]}
      />

      <ResourcePage
        title="Addresses" subtitle="Specific offices or departments within an organization"
        endpoint="/api/v1/letter-addresses/"
        columns={[
          { key: "organization_name", label: "Organization" }, { key: "department", label: "Department" },
          { key: "city", label: "City" }, { key: "is_default", label: "Default", badge: true },
        ]}
        formFields={[
          { name: "organization", label: "Organization", type: "select", required: true,
            optionsFrom: { endpoint: "/api/v1/letter-organizations/", labelKey: "name" } },
          { name: "department", label: "Department" },
          { name: "city", label: "City", required: true },
          { name: "street_address", label: "Street address" },
          { name: "contact_person", label: "Contact person" },
        ]}
      />

      <ResourcePage
        title="Letter categories" subtitle="e.g. Extension Request, Customs Query"
        endpoint="/api/v1/letter-categories/"
        columns={[{ key: "name", label: "Name" }, { key: "description", label: "Description" }]}
        formFields={[{ name: "name", label: "Name", required: true }, { name: "description", label: "Description" }]}
      />
    </div>
  );
}
