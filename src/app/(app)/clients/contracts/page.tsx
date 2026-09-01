"use client";

import { ApiWorkbench, type WorkbenchResource } from "@/components/ApiWorkbench";
import { IconUsers } from "@/components/icons";

const resources: WorkbenchResource[] = [
  {
    key: "service-types", label: "Service types", endpoint: "/api/v1/service-types/",
    description: "Maintain the shared service catalogue used by fleet maintenance and operational workflows.",
    columns: [{ key: "name", label: "Service" }, { key: "code", label: "Code" }, { key: "description", label: "Description" }, { key: "status", label: "Status", badge: true }],
    fields: [{ name: "name", label: "Name", required: true }, { name: "code", label: "Code", required: true }, { name: "description", label: "Description", type: "textarea" }], canDelete: true,
  },
  {
    key: "personnel", label: "Client personnel", endpoint: "/api/v1/client-personnel/",
    description: "Keep operational, logistics, and payment contacts attached to the correct client account.",
    columns: [{ key: "name", label: "Contact" }, { key: "title", label: "Title" }, { key: "department", label: "Department" }, { key: "phone", label: "Phone" }, { key: "email", label: "Email" }, { key: "is_primary_contact", label: "Primary" }],
    fields: [
      { name: "client", label: "Client", type: "searchable", endpoint: "/api/v1/clients/", labelKey: "name", required: true },
      { name: "name", label: "Contact name", required: true }, { name: "title", label: "Job title" }, { name: "department", label: "Department" },
      { name: "phone", label: "Phone" }, { name: "email", label: "Email" },
      { name: "is_primary_contact", label: "Primary client contact", type: "checkbox" },
      { name: "contact_for_clearance", label: "Clearance contact", type: "checkbox" },
      { name: "contact_for_transportation", label: "Transportation contact", type: "checkbox" },
      { name: "contact_for_payment", label: "Payment contact", type: "checkbox" },
      { name: "notes", label: "Notes", type: "textarea" },
    ], canDelete: true,
  },
  {
    key: "templates", label: "Term templates", endpoint: "/api/v1/contract-term-templates/",
    description: "Reusable commercial clauses that can be applied consistently when trips are contracted.",
    columns: [{ key: "name", label: "Template" }, { key: "contract_term", label: "Term" }, { key: "display_order", label: "Order" }, { key: "is_default", label: "Default" }, { key: "status", label: "Status", badge: true }],
    fields: [{ name: "name", label: "Template name", required: true }, { name: "contract_term", label: "Contract term", type: "textarea", required: true }, { name: "display_order", label: "Display order", type: "number", defaultValue: "0" }, { name: "is_default", label: "Apply by default", type: "checkbox" }], canDelete: true,
  },
  {
    key: "trip-terms", label: "Trip terms", endpoint: "/api/v1/trip-contract-terms/",
    description: "The immutable commercial terms actually attached to each trip, including negotiated custom clauses.",
    columns: [{ key: "trip", label: "Trip" }, { key: "contract_term", label: "Term" }, { key: "display_order", label: "Order" }, { key: "is_custom", label: "Custom" }, { key: "status", label: "Status", badge: true }],
    fields: [{ name: "trip", label: "Trip", type: "searchable", endpoint: "/api/v1/trips/", labelKey: "reference", required: true }, { name: "template", label: "Template", type: "searchable", endpoint: "/api/v1/contract-term-templates/", labelKey: "name" }, { name: "contract_term", label: "Contract term", type: "textarea", required: true }, { name: "display_order", label: "Display order", type: "number", defaultValue: "0" }, { name: "is_custom", label: "This is a negotiated custom term", type: "checkbox" }], canDelete: true,
  },
];

export default function ClientContractsPage() {
  return <ApiWorkbench title="Client contracts" subtitle="Service catalogue, client contacts, reusable clauses, and trip-specific commercial terms." icon={<IconUsers className="h-6 w-6" />} resources={resources} />;
}
