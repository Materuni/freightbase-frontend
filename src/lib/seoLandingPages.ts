export type SeoLandingPage = {
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  problemTitle: string;
  problem: string;
  featuresTitle: string;
  features: Array<{ title: string; description: string }>;
  workflowTitle: string;
  workflow: string[];
  related: string[];
};

export const SEO_LANDING_PAGES: SeoLandingPage[] = [
  {
    slug: "clearing-forwarding-software",
    title: "Clearing & Forwarding Software Tanzania | Shehena",
    description: "Manage customs files, documents, responsibilities, transport activity, invoicing and receivables with clearing and forwarding software built for Tanzania.",
    eyebrow: "Clearing and forwarding software Tanzania",
    h1: "Clearing and Forwarding Software Built for Daily Operations",
    intro: "Manage customs files, clients, documentation, clearance status, transport activity, invoicing and receivables from one connected system built for clearing agents in Tanzania and East Africa.",
    problemTitle: "Keep every clearing file moving",
    problem: "A clearing operation slows down when documents, status updates, disbursements and customer billing live in different places. Shehena keeps the operational record together so the responsible person and next step are clear.",
    featuresTitle: "One system for the complete clearing workflow",
    features: [
      { title: "Customer jobs and files", description: "Connect each clearance file to the right client, job and commercial record." },
      { title: "Documents and stages", description: "Keep required documentation and clearance progress visible stage by stage." },
      { title: "Responsibilities", description: "Record ownership so the team knows who is handling each active file." },
      { title: "Transport linkage", description: "Connect cleared cargo to trips and vehicle activity without starting a second record." },
      { title: "Disbursements and expenses", description: "Track operational costs against the work that created them." },
      { title: "Invoicing and receivables", description: "Move completed work into billing and see what each customer still owes." },
    ],
    workflowTitle: "From instruction to payment",
    workflow: ["Create the client job", "Open and assign the clearance file", "Track documents and clearance stages", "Connect transport activity", "Invoice the completed work", "Follow the customer balance"],
    related: ["transport-management-system", "freight-forwarding-software", "logistics-invoicing-software"],
  },
  {
    slug: "transport-management-system",
    title: "Transport Management System Tanzania | Shehena",
    description: "Plan dispatch, drivers, vehicles, routes, trips, fuel, expenses, delivery and invoicing with a transport management system built for Tanzania.",
    eyebrow: "Transport management system Tanzania",
    h1: "Run Every Transport Job From Dispatch to Invoice",
    intro: "Shehena is a transport management system for haulage and logistics companies that need one view of drivers, vehicles, routes, trips, fuel, expenses, delivery and invoicing.",
    problemTitle: "Replace scattered trip updates with one operational record",
    problem: "Dispatch should not depend on a WhatsApp thread, a paper trip sheet and a separate billing spreadsheet. Shehena gives operations, fleet and finance the same trip record from assignment through delivery.",
    featuresTitle: "Transport operations your whole team can follow",
    features: [
      { title: "Dispatch and assignments", description: "Assign the right vehicle and driver while keeping availability visible." },
      { title: "Routes and trip status", description: "Record origins, destinations and operational progress for every trip." },
      { title: "Drivers and vehicles", description: "Keep the people and assets behind each movement connected to the job." },
      { title: "Fuel and expenses", description: "Record fuel orders and operating costs against the vehicle or trip." },
      { title: "Delivery records", description: "Give the team a shared view of what is active, waiting or completed." },
      { title: "Trip invoicing", description: "Turn completed transport work into invoices without re-entering the job." },
    ],
    workflowTitle: "A connected transport workflow",
    workflow: ["Create the transport job", "Assign a vehicle and driver", "Track the route and trip status", "Record fuel and expenses", "Complete delivery", "Invoice and collect"],
    related: ["fleet-management-software", "logistics-invoicing-software", "freight-forwarding-software"],
  },
  {
    slug: "fleet-management-software",
    title: "Fleet Management Software for Logistics Companies | Shehena",
    description: "Know vehicle availability, assignments, trips, maintenance, drivers and fuel usage with fleet management software for logistics companies in Tanzania.",
    eyebrow: "Fleet management software Tanzania",
    h1: "Know What Every Vehicle Is Doing",
    intro: "Shehena gives logistics and haulage companies a practical fleet operations system for vehicle availability, assignments, trips, maintenance, drivers, fuel usage and operational history.",
    problemTitle: "See fleet capacity before making another phone call",
    problem: "Vehicle information is most useful when it is connected to active work. Shehena shows which trucks are available, assigned, in transit or under maintenance and keeps their trip and fuel history close by.",
    featuresTitle: "Manage fleet operations, not just a vehicle list",
    features: [
      { title: "Vehicle availability", description: "See which assets are available for dispatch and which are already committed." },
      { title: "Trip assignments", description: "Connect every assigned truck to the job, route and driver it is serving." },
      { title: "Driver records", description: "Keep driver details and operational assignments visible to the fleet team." },
      { title: "Maintenance status", description: "Separate available vehicles from assets that are under maintenance." },
      { title: "Fuel usage", description: "Record fuel orders and review usage by vehicle or trip." },
      { title: "Operating history", description: "Review the work and costs connected to each vehicle over time." },
    ],
    workflowTitle: "From available asset to completed trip",
    workflow: ["Review vehicle availability", "Choose a truck and driver", "Assign them to a trip", "Record operational status", "Capture fuel and expenses", "Return the asset to availability"],
    related: ["transport-management-system", "logistics-invoicing-software", "freight-forwarding-software"],
  },
  {
    slug: "freight-forwarding-software",
    title: "Freight Forwarding Software Tanzania | Shehena",
    description: "Connect customer jobs, clearing, transport, documents, charges and billing with freight forwarding software for Tanzania and East Africa.",
    eyebrow: "Freight forwarding software Tanzania",
    h1: "Connect Every Part of the Freight Forwarding Job",
    intro: "Shehena is freight forwarding software that connects customer jobs, customs clearance, transport activity, documentation, charges, invoicing and receivables in one company workspace.",
    problemTitle: "Keep one continuous record behind every shipment",
    problem: "Forwarding work crosses commercial, clearing, transport and finance teams. When each department keeps its own version, updates are repeated and billing is delayed. Shehena keeps the shipment connected from instruction to payment.",
    featuresTitle: "Built around real forwarding operations",
    features: [
      { title: "Clients and jobs", description: "Start with the customer instruction and keep related activity attached to it." },
      { title: "Clearance files", description: "Track customs documentation, responsibilities and progress in the same workspace." },
      { title: "Transport activity", description: "Connect trips, vehicles and drivers when the job includes inland movement." },
      { title: "Documents", description: "Keep operational documents connected to the records your team already uses." },
      { title: "Charges and costs", description: "See the commercial activity behind the shipment without another spreadsheet." },
      { title: "Billing and collection", description: "Create invoices and follow outstanding customer balances from finance." },
    ],
    workflowTitle: "One forwarding job across every department",
    workflow: ["Record the customer instruction", "Open the operational files", "Track clearing and documentation", "Coordinate transport", "Prepare customer billing", "Monitor receivables"],
    related: ["clearing-forwarding-software", "transport-management-system", "logistics-invoicing-software"],
  },
  {
    slug: "logistics-invoicing-software",
    title: "Logistics Invoicing & Receivables Software | Shehena",
    description: "Invoice completed logistics work sooner, track customer balances and manage receivables with billing connected to trips and clearance files.",
    eyebrow: "Logistics invoicing software",
    h1: "Turn Completed Logistics Work Into Revenue Faster",
    intro: "Shehena connects logistics billing and receivables to the clearing files, trips, charges and customers that created them, helping finance teams reduce unbilled work and follow outstanding balances.",
    problemTitle: "Stop completed jobs from waiting in a billing spreadsheet",
    problem: "Late invoicing often begins with missing operational information. When finance can see the completed job and its connected charges, the team can bill sooner and follow collection from the same customer record.",
    featuresTitle: "Finance connected to daily logistics operations",
    features: [
      { title: "Connected billing", description: "Create invoices from the operational records behind the customer job." },
      { title: "Customer balances", description: "See invoiced, outstanding and overdue amounts for each customer." },
      { title: "Receivables ageing", description: "Identify older unpaid invoices before they disappear into month-end reporting." },
      { title: "Payments", description: "Record collection activity and keep the invoice status current." },
      { title: "Trip and file context", description: "Trace billed work back to the trip or clearance activity that produced it." },
      { title: "Management visibility", description: "Give decision-makers a clearer view of what has been billed and what is owed." },
    ],
    workflowTitle: "From completed work to collected payment",
    workflow: ["Complete the trip or clearance work", "Confirm charges", "Create the customer invoice", "Send and track it", "Record payment", "Review outstanding receivables"],
    related: ["clearing-forwarding-software", "transport-management-system", "freight-forwarding-software"],
  },
];

export const SEO_LANDING_PAGE_BY_SLUG = new Map(
  SEO_LANDING_PAGES.map((page) => [page.slug, page]),
);
