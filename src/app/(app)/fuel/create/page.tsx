"use client";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { Button, Field, Select, TextArea } from "@/components/primitives";
import { SearchableSelect } from "@/components/SearchableSelect";
import { TripDetailSection as Card } from "@/components/trips/TripDetailSection";
import { IconFuel, IconRevenue } from "@/components/icons";
import { ORDER_TYPES, fuelMoney, fuelNum } from "@/components/fuel/format";
import type { FuelOrderSource } from "@/components/fuel/types";
import { formatClientName } from "@/lib/textFormatting";

/* Create a fuel order, by type as on Thosmamis: pick what the fuel is for
   (cargo trip, clearance file, office), then only the fields that type
   needs; the provider's latest price fills the price per litre. */

interface Assignment { id: string; truck_unit_display: string; vehicle: string; driver_name: string; assignment_status: string }

function TypeCard({ type, active, onClick }: { type: FuelOrderSource; active: boolean; onClick: () => void }) {
  const t = ORDER_TYPES[type];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-w-0 items-start gap-3 rounded-xl border p-4 text-left transition ${
        active ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500" : "border-ink-200 bg-white hover:border-ink-300 hover:bg-ink-50"
      }`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg [&>svg]:h-5 [&>svg]:w-5 ${t.tone}`}>{t.icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink-900">{t.label}</span>
        <span className="block text-xs text-ink-500">{t.help}</span>
      </span>
    </button>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

function CreateFuelOrder() {
  const router = useRouter();
  const params = useSearchParams();
  const [source, setSource] = useState<FuelOrderSource>((params.get("type") as FuelOrderSource) || (params.get("clearance_file") ? "clearance" : "cargo"));
  const [trip, setTrip] = useState(params.get("trip") ?? "");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignment, setAssignment] = useState("");
  const [clearanceFile, setClearanceFile] = useState(params.get("clearance_file") ?? "");
  const [vehicle, setVehicle] = useState("");
  const [officeAsset, setOfficeAsset] = useState("");
  const [provider, setProvider] = useState("");
  const [station, setStation] = useState("");
  const [stations, setStations] = useState<{ value: string; label: string }[]>([]);
  const [liters, setLiters] = useState("");
  const [price, setPrice] = useState("");
  const [priceNote, setPriceNote] = useState<string | null>(null);
  const [currency, setCurrency] = useState("TZS");
  const [paymentType, setPaymentType] = useState("deposit");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Trucks on the chosen trip.
  useEffect(() => {
    setAssignment("");
    if (!trip) { setAssignments([]); return; }
    api.get(`/api/v1/truck-assignments/?trip=${trip}`)
      .then((r) => {
        const rows = (apiList(r.data) as Assignment[]).filter((a) => a.assignment_status !== "cancelled");
        setAssignments(rows);
        if (rows.length === 1) setAssignment(rows[0].id);
      })
      .catch(() => setAssignments([]));
  }, [trip]);

  // The provider's stations and its latest price.
  useEffect(() => {
    setStation(""); setStations([]); setPriceNote(null);
    if (!provider) return;
    api.get(`/api/v1/stations/?provider=${provider}`)
      .then((r) => setStations(apiList(r.data).map((s: any) => ({ value: s.id, label: s.location ? `${s.name} · ${s.location}` : s.name }))))
      .catch(() => {});
    api.get(`/api/v1/price-snapshots/?provider=${provider}`)
      .then((r) => {
        const latest = apiList(r.data)[0] as { price_per_liter: string; currency: string; effective_from: string } | undefined;
        if (latest) {
          setPrice(String(fuelNum(latest.price_per_liter)));
          setCurrency(latest.currency || "TZS");
          setPriceNote(`Latest price from ${new Date(latest.effective_from).toLocaleDateString("en-GB")}`);
        }
      })
      .catch(() => {});
  }, [provider]);

  const cost = fuelNum(liters) * fuelNum(price);
  const chosenTruck = useMemo(() => assignments.find((a) => a.id === assignment), [assignments, assignment]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (source === "cargo" && !trip) errs.trip = "Choose the trip.";
    if (source === "cargo" && assignments.length > 0 && !assignment) errs.assignment = "Choose the truck.";
    if (source === "clearance" && !clearanceFile) errs.clearance_file = "Choose the clearance file.";
    if (source === "office" && !officeAsset) errs.office_asset = "Choose the vehicle or generator.";
    if (!provider) errs.provider = "Choose the provider.";
    if (!(fuelNum(liters) > 0)) errs.liters = "Enter the litres.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true); setFormError(null);
    const body: Record<string, unknown> = {
      order_source: source,
      provider,
      station: station || null,
      liters_requested: String(fuelNum(liters)),
      unit_price: String(fuelNum(price)),
      currency,
      payment_type: paymentType,
      reference_code: reference.trim(),
      notes: notes.trim(),
    };
    if (source === "cargo") Object.assign(body, { trip, truck_assignment: assignment || null, vehicle: chosenTruck?.vehicle ?? null });
    if (source === "clearance") Object.assign(body, { clearance_file: clearanceFile, vehicle: vehicle || null });
    if (source === "office") Object.assign(body, { office_asset: officeAsset });
    try {
      const { data } = await api.post("/api/v1/fuel-orders/", body);
      router.push(`/fuel/${data.id}`);
    } catch (err: any) {
      const d = err.response?.data;
      setFormError(d?.detail || (d && typeof d === "object" ? Object.entries(d).map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`).join(" · ") : "Couldn't create the order."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
      <div className="border-b border-ink-200 pb-5">
        <Link href="/fuel" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 transition hover:text-ink-800">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to fuel orders
        </Link>
        <h1 className="text-2xl font-bold text-ink-900">Create fuel order</h1>
        <p className="mt-1 text-sm text-ink-500">It goes for approval once created; it is issued after approval.</p>
      </div>

      <Card title="What is the fuel for?" icon={<IconFuel />}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(Object.keys(ORDER_TYPES) as FuelOrderSource[]).map((t) => (
            <TypeCard key={t} type={t} active={source === t} onClick={() => { setSource(t); setErrors({}); }} />
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {source === "cargo" && (
            <Row>
              <SearchableSelect
                label="Trip *"
                placeholder="Type a trip number, e.g. 046/2026"
                value={trip}
                onChange={(v) => setTrip(v)}
                endpoint="/api/v1/trips/"
                minSearchLength={0}
                mapItem={(t: any) => ({ value: t.id, label: t.reference, description: [formatClientName(t.client_name), t.destination].filter(Boolean).join(" · ") })}
                error={errors.trip}
              />
              <Select
                label={assignments.length ? "Truck *" : "Truck"}
                value={assignment}
                onChange={(e) => setAssignment(e.target.value)}
                disabled={!trip || assignments.length === 0}
                placeholder={!trip ? "Choose the trip first" : assignments.length === 0 ? "No trucks on this trip" : "Choose the truck…"}
                error={errors.assignment}
                hint={chosenTruck?.driver_name ? `Driver: ${chosenTruck.driver_name}` : undefined}
              >
                {assignments.map((a) => <option key={a.id} value={a.id}>{a.truck_unit_display}</option>)}
              </Select>
            </Row>
          )}
          {source === "clearance" && (
            <Row>
              <SearchableSelect
                label="Clearance file *"
                placeholder="Type a file number, e.g. 012/2026"
                value={clearanceFile}
                onChange={(v) => setClearanceFile(v)}
                endpoint="/api/v1/clearance-files/"
                minSearchLength={0}
                mapItem={(f: any) => ({ value: f.id, label: f.file_ref, description: formatClientName(f.client_name) })}
                error={errors.clearance_file}
              />
              <SearchableSelect
                label="IT truck (optional)"
                placeholder="Type a plate…"
                value={vehicle}
                onChange={(v) => setVehicle(v)}
                endpoint="/api/v1/vehicles/"
                minSearchLength={0}
                mapItem={(v: any) => ({ value: v.id, label: v.plate_number ? `${v.plate_number} · ${v.name}` : v.name })}
              />
            </Row>
          )}
          {source === "office" && (
            <SearchableSelect
              label="Vehicle or generator *"
              placeholder="Type a name or plate…"
              value={officeAsset}
              onChange={(v) => setOfficeAsset(v)}
              endpoint="/api/v1/office-assets/"
              minSearchLength={0}
              mapItem={(a: any) => ({ value: a.id, label: a.name, description: a.plate_or_identifier || undefined })}
              error={errors.office_asset}
            />
          )}
        </div>
      </Card>

      <Card title="Fuel and provider" icon={<IconRevenue />} tone="bg-success-50 text-success-600">
        <div className="space-y-4">
          <Row>
            <SearchableSelect
              label="Provider *"
              placeholder="Type a provider name…"
              value={provider}
              onChange={(v) => setProvider(v)}
              endpoint="/api/v1/providers/"
              minSearchLength={0}
              mapItem={(p: any) => ({ value: p.id, label: p.name })}
              error={errors.provider}
            />
            <Select
              label="Fuel station"
              value={station}
              onChange={(e) => setStation(e.target.value)}
              disabled={!provider || stations.length === 0}
              placeholder={!provider ? "Choose the provider first" : stations.length === 0 ? "No stations listed" : "Any station"}
            >
              {stations.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </Row>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Litres requested *" type="number" min={0} step="0.01" value={liters} onChange={(e) => setLiters(e.target.value)} error={errors.liters} placeholder="e.g. 300" />
            <Field label="Price per litre" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} hint={priceNote ?? undefined} placeholder="e.g. 3200" />
            <Select label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="TZS">TZS</option>
              <option value="USD">USD</option>
              <option value="ZMW">ZMW</option>
            </Select>
          </div>
          <Row>
            <Select label="Payment" value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
              <option value="deposit">From the provider deposit</option>
              <option value="credit">On credit</option>
            </Select>
            <Field label="Reference code" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Provider's reference, if any" />
          </Row>
          <TextArea label="Notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything the approver should know" />
          <div className="flex items-center justify-between rounded-lg border border-ink-200 bg-ink-50/70 px-4 py-3 text-sm">
            <span className="text-ink-600">Estimated cost</span>
            <span className="font-semibold tabular-nums text-ink-900">{cost > 0 ? fuelMoney(cost, currency) : "—"}</span>
          </div>
        </div>
      </Card>

      {formError && <p className="rounded-xl border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-700">{formError}</p>}

      <div className="flex justify-end gap-2">
        <Link href="/fuel"><Button type="button" variant="ghost">Cancel</Button></Link>
        <Button type="submit" loading={saving}>Create order</Button>
      </div>
    </form>
  );
}

export default function CreateFuelOrderPage() {
  return (
    <Suspense>
      <CreateFuelOrder />
    </Suspense>
  );
}
