"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { usePermissions } from "@/lib/permissions";
import { Button, Card } from "@/components/primitives";
import { AmountInput } from "@/components/finance/AmountInput";
import { maskAmountInput, parseAmountFromDisplay } from "@/lib/amountFormatting";
import { fetchDefaultExchangeRate, refreshDefaultExchangeRate, type ExchangeRateSetting } from "@/lib/exchangeRate";

/**
 * The workspace's default TZS/USD rate. New clearance files copy it into their
 * own rate when created, and the trip form pre-fills from it; each file and trip
 * then keeps its own figure, so changing this never rewrites existing records.
 */
export function ExchangeRateSettingsForm() {
  const canEdit = usePermissions((s) => s.isOwnerOrHOD);
  const [setting, setSetting] = useState<ExchangeRateSetting | null>(null);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchDefaultExchangeRate().then((s) => {
      setSetting(s);
      setValue(s?.tzs_per_usd ? maskAmountInput(s.tzs_per_usd, "") : "");
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const raw = parseAmountFromDisplay(value);
    if (!(parseFloat(raw) > 0)) { setError("Enter the rate: how many TZS make 1 USD."); return; }
    setSaving(true); setError(null); setSaved(false);
    try {
      const { data } = await api.patch<ExchangeRateSetting>("/api/v1/exchange-rate-settings/", { tzs_per_usd: raw });
      setSetting(data);
      refreshDefaultExchangeRate(data);
      setSaved(true);
    } catch (err: any) {
      const d = err.response?.data;
      setError((Array.isArray(d?.tzs_per_usd) ? d.tzs_per_usd[0] : d?.detail) || "Couldn't save the rate.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={submit} className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-ink-900">Default exchange rate</h2>
          <p className="mt-1 text-sm text-ink-500">
            Used for dollar amounts on clearance files and trips. Each new file and trip records this rate as its own,
            so changing it here does not change the rate on files or trips that already exist.
          </p>
        </div>
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[minmax(0,18rem)_auto]">
          <AmountInput
            label="1 USD = TZS"
            currency=""
            placeholder="e.g. 2,550"
            value={value}
            disabled={!canEdit}
            error={error ?? undefined}
            onValueChange={(v) => { setValue(v); setSaved(false); }}
          />
          {canEdit && <Button type="submit" loading={saving} className="sm:mb-0.5">Save rate</Button>}
        </div>
        <p className="text-xs text-ink-400">
          {setting?.updated_at
            ? <>Last changed {new Date(setting.updated_at).toLocaleString("en-GB")}{setting.updated_by_name ? ` by ${setting.updated_by_name}` : ""}.</>
            : "Not set yet. Until it is, new files and trips start with a blank rate."}
          {saved && <span className="ml-2 font-semibold text-success-700">Saved.</span>}
        </p>
        {!canEdit && <p className="text-xs text-ink-400">Only owners, admins and heads of department can change it.</p>}
      </form>
    </Card>
  );
}
