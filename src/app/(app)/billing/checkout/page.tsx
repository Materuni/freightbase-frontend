"use client";
/* Checkout for the workspace's Shehena subscription.
   /billing/checkout?plan=<code>      choose months + pay
   /billing/checkout?checkout=<id>    follow a payment (after a phone prompt
                                      or coming back from a card page)      */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button, Card } from "@/components/primitives";
import { IconCheck, IconShield } from "@/components/icons";

interface Quote {
  plan: { code: string; name: string; description: string; user_cap: number | null; monthly_price: string; currency: string; features: string[] };
  current_plan: { code: string; name: string };
  months: number; amount: string; currency: string; period_start: string; period_end: string;
  extends_current_period: boolean; plan_change: "same" | "now" | "scheduled"; plan_change_on: string | null; month_options: number[];
}
interface Options { online: boolean; provider_label: string; flow: string; needs_phone: boolean; networks: string[]; bank_instructions: string }
interface Checkout {
  id: string; plan: { code: string; name: string }; months: number; amount: string; currency: string; status: string;
  redirect_url: string; instructions: string; failure_reason: string; provider: string; provider_reference: string;
  phone: string; network: string; paid_until: string | null; period_start: string | null; receipt: string; paid_at: string | null;
}

const fmt = (v: string | number, c: string) => `${c} ${Number(v || 0).toLocaleString("en-US", { maximumFractionDigits: c === "USD" ? 2 : 0 })}`;
const date = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
const errorOf = (e: unknown, f: string) => ((e as { response?: { data?: { detail?: string } } })?.response?.data?.detail) ?? f;
const NETWORK_TONE: Record<string, string> = {
  "M-Pesa": "bg-red-600", "Mixx by Yas": "bg-sky-600", "Airtel Money": "bg-rose-600", "HaloPesa": "bg-orange-500", "AzamPesa": "bg-blue-700",
};
const initials = (n: string) => n.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const pretty = (digits: string) => digits.replace(/^255/, "0").replace(/(\d{4})(\d{3})(\d{0,3})/, "$1 $2 $3").trim();

function Steps({ at }: { at: 1 | 2 | 3 }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-xs font-semibold">
      {["Plan", "Approve", "Confirmed"].map((label, i) => {
        const n = i + 1, done = n < at, on = n === at;
        return (
          <li key={label} className="flex items-center gap-2">
            <span className={`grid h-6 w-6 place-items-center rounded-full ${done ? "bg-brand-600 text-white" : on ? "bg-brand-50 text-brand-700 ring-2 ring-brand-500" : "bg-ink-100 text-ink-400"}`}>
              {done ? <IconCheck className="h-3.5 w-3.5" /> : n}
            </span>
            <span className={on || done ? "text-ink-800" : "text-ink-400"}>{label}</span>
            {n < 3 && <span className="mx-1 h-px w-8 bg-ink-200" />}
          </li>
        );
      })}
    </ol>
  );
}

function Waiting({ c, onTest, testing, onCancel, slow }: { c: Checkout; onTest?: (o: "paid" | "failed") => void; testing: boolean; onCancel: () => void; slow: boolean }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <div className="relative mb-7 grid h-24 w-24 place-items-center">
        <span className="checkout-ring absolute inset-0 rounded-full bg-brand-200" />
        <span className="checkout-ring checkout-ring-delay absolute inset-0 rounded-full bg-brand-200" />
        <span className="relative grid h-20 w-20 place-items-center rounded-full brand-gradient text-white shadow-lg">
          <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18h2" />
          </svg>
        </span>
      </div>
      <h2 className="text-xl font-bold text-ink-900">Check your phone</h2>
      <p className="mt-2 max-w-sm text-sm text-ink-600">
        {c.phone ? <>We sent a payment prompt to <strong className="text-ink-900">{pretty(c.phone)}</strong>{c.network ? ` (${c.network})` : ""}. </> : null}
        Enter your PIN to approve <strong className="text-ink-900">{fmt(c.amount, c.currency)}</strong>.
      </p>
      <p className="mt-4 flex items-center gap-2 text-xs text-ink-500">
        <span className="h-3 w-3 animate-spin rounded-full border-2 border-ink-300 border-t-brand-600" /> Waiting for confirmation — this page updates by itself
      </p>
      {slow && (
        <p className="mt-4 max-w-sm rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-600">
          No prompt? Make sure the phone is on and has network, then try again. You won&apos;t be charged twice.
        </p>
      )}
      {onTest && (
        <div className="mt-6 w-full max-w-xs rounded-xl border border-dashed border-warning-300 bg-warning-50 p-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-warning-700">Test mode · play the phone</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={testing} onClick={() => onTest("failed")}>Decline</Button>
            <Button disabled={testing} onClick={() => onTest("paid")}>Approve</Button>
          </div>
        </div>
      )}
      <button type="button" onClick={onCancel} className="mt-6 text-sm font-medium text-ink-500 hover:text-ink-800">
        {slow ? "Try again" : "Use a different number"}
      </button>
    </div>
  );
}

function Success({ c }: { c: Checkout }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <svg viewBox="0 0 56 56" className="checkout-tick mb-6 h-24 w-24 text-success-600" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="28" cy="28" r="26" className="fill-success-50" />
        <path d="M17 29l7 7 15-16" />
      </svg>
      <h2 className="text-2xl font-bold text-ink-900">Payment received</h2>
      <p className="mt-2 text-sm text-ink-600">Thank you — your workspace is paid until <strong className="text-ink-900">{date(c.paid_until)}</strong>.</p>
      <dl className="checkout-fade-up mt-6 w-full max-w-sm divide-y divide-ink-100 rounded-xl border border-ink-100 text-left text-sm">
        {[
          ["Amount", fmt(c.amount, c.currency)],
          ["Plan", `${c.plan.name} · ${c.months} month${c.months === 1 ? "" : "s"}`],
          ["Covers", `${date(c.period_start)} – ${date(c.paid_until)}`],
          ["Paid with", [c.network, c.phone ? pretty(c.phone) : ""].filter(Boolean).join(" · ") || "—"],
          ["Receipt", c.receipt || "—"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium text-ink-900">{v}</dd></div>
        ))}
      </dl>
      <div className="checkout-fade-up mt-6 flex gap-3">
        <Link href="/billing"><Button variant="secondary">View billing</Button></Link>
        <Link href="/dashboard"><Button>Back to work</Button></Link>
      </div>
    </div>
  );
}

function Failed({ c, onRetry }: { c: Checkout; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <span className="mb-6 grid h-20 w-20 place-items-center rounded-full bg-error-50 text-error-600">
        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M7 7l10 10M17 7 7 17" /></svg>
      </span>
      <h2 className="text-xl font-bold text-ink-900">{c.status === "expired" ? "The payment wasn't completed" : "The payment didn't go through"}</h2>
      <p className="mt-2 max-w-sm text-sm text-ink-600">{c.failure_reason || "Nothing was charged."} You can try again with the same or another number.</p>
      <Button className="mt-6" onClick={onRetry}>Try again</Button>
    </div>
  );
}

function CheckoutPage() {
  const params = useSearchParams();
  const router = useRouter();
  const planCode = params.get("plan") || "";
  const checkoutId = params.get("checkout") || "";

  const [options, setOptions] = useState<Options | null>(null);
  const [workspace, setWorkspace] = useState<{ status: string; plan: string } | null>(null);
  const [months, setMonths] = useState(1);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [network, setNetwork] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [testing, setTesting] = useState(false);
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [now, setNow] = useState(Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.get("/api/v1/billing/subscription/").then((r) => {
      setOptions(r.data.payment_options);
      setWorkspace({ status: r.data.status, plan: r.data.plan.code });
      setNetwork((n) => n || r.data.payment_options.networks?.[0] || "");
    }).catch(() => setError("Couldn't load your subscription."));
  }, []);

  useEffect(() => {
    if (!planCode || checkoutId) return;
    setQuote(null);
    api.get("/api/v1/billing/checkouts/quote/", { params: { plan: planCode, months } })
      .then((r) => { setQuote(r.data); setError(null); })
      .catch((e) => setError(errorOf(e, "Couldn't price this plan.")));
  }, [planCode, months, checkoutId]);

  const poll = useCallback(async (id: string) => {
    try {
      const { data } = await api.get<Checkout>(`/api/v1/billing/checkouts/${id}/`);
      setCheckout(data);
      if (data.status === "pending") timer.current = setTimeout(() => poll(id), 3000);
    } catch { timer.current = setTimeout(() => poll(id), 5000); }
  }, []);

  useEffect(() => {
    if (!checkoutId) return;
    setStartedAt(Date.now());
    poll(checkoutId);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [checkoutId, poll]);

  useEffect(() => {
    if (checkout?.status !== "pending") return;
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, [checkout?.status]);

  async function pay() {
    if (!quote || !options) return;
    setBusy(true); setError(null);
    try {
      const { data } = await api.post<Checkout>("/api/v1/billing/checkouts/", { plan_code: quote.plan.code, months, phone, network });
      if (data.redirect_url) { window.location.href = data.redirect_url; return; }
      setCheckout(data);
      router.replace(`/billing/checkout?checkout=${data.id}`);
    } catch (e) { setError(errorOf(e, "Couldn't start the payment.")); }
    finally { setBusy(false); }
  }

  async function test(outcome: "paid" | "failed") {
    if (!checkout) return;
    setTesting(true);
    try { await api.post("/api/v1/billing/sandbox/complete/", { reference: checkout.provider_reference, outcome }); }
    catch { setError("Test mode is off on this server."); }
    finally { setTesting(false); if (timer.current) clearTimeout(timer.current); poll(checkout.id); }
  }

  function retry() {
    if (timer.current) clearTimeout(timer.current);
    const code = checkout?.plan.code || planCode;
    setCheckout(null);
    router.replace(`/billing/checkout?plan=${code}`);
  }

  const phoneOk = useMemo(() => phone.replace(/\D/g, "").length >= 9, [phone]);
  const step: 1 | 2 | 3 = checkout?.status === "paid" ? 3 : checkout ? 2 : 1;
  const slow = checkout?.status === "pending" && now - startedAt > 75_000;

  // The heading says what is happening, not "Checkout".
  const planName = checkout?.plan.name || quote?.plan.name || "";
  const heading = checkout?.status === "paid" ? "You're all set"
    : checkout?.status === "pending" ? "Approve the payment on your phone"
    : checkout ? "Let's try that again"
    : !quote ? "Choose your plan"
    : quote.plan.code === workspace?.plan && workspace?.status === "active" ? `Renew your ${planName} plan`
    : quote.plan_change === "scheduled" ? `Switch to ${planName}`
    : workspace?.status === "trialing" ? `Start your ${planName} plan`
    : quote.plan_change === "now" && quote.current_plan.code !== quote.plan.code ? `Upgrade to ${planName}`
    : `Pay for your ${planName} plan`;
  const subheading = checkout?.status === "paid" ? "Your payment is confirmed and your plan is extended."
    : checkout?.status === "pending" ? "We're waiting for the mobile money network to confirm."
    : checkout ? "Nothing was charged. You can pay again below."
    : "Review your plan, choose how long, and pay securely with mobile money.";

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-2 flex items-center justify-between gap-4">
        <Link href="/billing" className="text-sm font-medium text-ink-500 hover:text-ink-800">← Billing</Link>
        <span className="flex items-center gap-1.5 text-xs text-ink-500"><IconShield className="h-4 w-4 text-success-600" /> Secure payment{options?.provider_label ? ` · ${options.provider_label}` : ""}</span>
      </div>
      <h1 className="text-2xl font-bold text-ink-900">{heading}</h1>
      <p className="mb-5 mt-1 text-sm text-ink-500">{subheading}</p>
      <Steps at={step} />

      {checkout ? (
        <Card className="mx-auto max-w-xl p-6 sm:p-8">
          {checkout.status === "pending" && (
            <Waiting c={checkout} slow={!!slow} testing={testing} onCancel={retry}
              onTest={checkout.provider === "sandbox" ? test : undefined} />
          )}
          {checkout.status === "paid" && <Success c={checkout} />}
          {(checkout.status === "failed" || checkout.status === "expired") && <Failed c={checkout} onRetry={retry} />}
          {error && <p className="mt-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
        </Card>
      ) : !planCode ? (
        <Card className="p-6 text-sm text-ink-600">Choose a plan on the <Link href="/billing" className="font-semibold text-brand-600">Billing page</Link> first.</Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* ── Order summary ── */}
          <Card className="p-6 lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Your plan</p>
            {!quote ? <div className="mt-4 h-40 animate-pulse rounded-xl bg-ink-50" /> : (
              <>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-2xl font-bold text-ink-900">{quote.plan.name}</h2>
                  <span className="text-sm text-ink-500">{fmt(quote.plan.monthly_price, quote.plan.currency)} / month</span>
                </div>
                {quote.plan.description && <p className="mt-1 text-sm text-ink-500">{quote.plan.description}</p>}

                <p className="mt-6 mb-2 text-sm font-semibold text-ink-800">How long?</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {quote.month_options.map((m) => (
                    <button key={m} type="button" onClick={() => setMonths(m)}
                      className={`rounded-xl border px-3 py-3 text-left transition ${m === months ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-ink-200 hover:border-ink-300"}`}>
                      <span className="block text-sm font-bold text-ink-900">{m} month{m === 1 ? "" : "s"}</span>
                      <span className="block text-xs text-ink-500">{fmt(Number(quote.plan.monthly_price) * m, quote.currency)}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-6 rounded-xl bg-ink-50 p-4 text-sm">
                  <div className="flex justify-between"><span className="text-ink-600">Covers</span><span className="font-medium text-ink-900">{date(quote.period_start)} – {date(quote.period_end)}</span></div>
                  {quote.extends_current_period && <p className="mt-1 text-xs text-ink-500">Added after your current paid period, so you lose no days.</p>}
                  {quote.plan_change === "now" && quote.current_plan.code !== quote.plan.code && (
                    <p className="mt-2 text-xs text-ink-600">You move from {quote.current_plan.name} to <strong>{quote.plan.name}</strong> as soon as the payment is confirmed.</p>
                  )}
                  {quote.plan_change === "scheduled" && (
                    <p className="mt-2 text-xs text-ink-600">You keep {quote.current_plan.name} until {date(quote.plan_change_on)}, then move to <strong>{quote.plan.name}</strong>.</p>
                  )}
                </div>

                <p className="mt-6 mb-2 text-sm font-semibold text-ink-800">Included</p>
                <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  <li className="flex items-center gap-2 text-sm text-ink-700"><IconCheck className="h-4 w-4 shrink-0 text-success-600" />{quote.plan.user_cap ? `Up to ${quote.plan.user_cap} team members` : "Unlimited team members"}</li>
                  {quote.plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-ink-700"><IconCheck className="h-4 w-4 shrink-0 text-success-600" />{f}</li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          {/* ── Payment ── */}
          <Card className="h-fit p-6 lg:col-span-2 lg:sticky lg:top-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Payment</p>
            {options && !options.online ? (
              <div className="mt-3 space-y-3 text-sm">
                <p className="text-ink-600">Pay by bank transfer or mobile money to:</p>
                <div className="whitespace-pre-line rounded-xl bg-ink-50 px-4 py-3 text-ink-800">{options.bank_instructions || "Contact Shehena support for our payment details."}</div>
                {quote && <p className="text-ink-600">Amount: <strong className="text-ink-900">{fmt(quote.amount, quote.currency)}</strong>. Use your workspace name as the reference; we&apos;ll extend your plan once it arrives.</p>}
              </div>
            ) : (
              <div className="mt-3 space-y-4">
                {options && options.networks.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium text-ink-800">Mobile money network</p>
                    <div className="grid grid-cols-2 gap-2">
                      {options.networks.map((n) => (
                        <button key={n} type="button" onClick={() => setNetwork(n)}
                          className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-sm transition ${n === network ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-ink-200 hover:border-ink-300"}`}>
                          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold text-white ${NETWORK_TONE[n] ?? "bg-ink-500"}`}>{initials(n)}</span>
                          <span className="truncate font-medium text-ink-800">{n}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {options?.needs_phone && (
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-ink-800">Phone number</span>
                    <span className="flex overflow-hidden rounded-xl border border-ink-200 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
                      <span className="grid place-items-center border-r border-ink-200 bg-ink-50 px-3 text-sm text-ink-500">🇹🇿 +255</span>
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="712 345 678"
                        className="min-w-0 flex-1 px-3 py-2.5 text-sm outline-none" />
                    </span>
                    <span className="mt-1 block text-xs text-ink-500">You&apos;ll get a prompt on this phone to approve with your PIN.</span>
                  </label>
                )}
                <div className="border-t border-ink-100 pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-ink-600">Total</span>
                    <span className="text-2xl font-bold tabular-nums text-ink-900">{quote ? fmt(quote.amount, quote.currency) : "—"}</span>
                  </div>
                  <p className="text-right text-xs text-ink-400">{months} month{months === 1 ? "" : "s"} · incl. all fees</p>
                </div>
                {error && <p className="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700">{error}</p>}
                <Button className="w-full" loading={busy} loadingLabel="Sending prompt…"
                  disabled={!quote || (options?.needs_phone && !phoneOk) || (!!options?.networks.length && !network)} onClick={pay}>
                  {options?.flow === "redirect" ? "Continue to secure payment" : `Pay ${quote ? fmt(quote.amount, quote.currency) : ""}`}
                </Button>
                <ul className="space-y-1.5 text-xs text-ink-500">
                  <li className="flex gap-2"><IconShield className="h-3.5 w-3.5 shrink-0 text-ink-400" /> Your PIN is entered on your phone only — we never see it.</li>
                  <li className="flex gap-2"><IconCheck className="h-3.5 w-3.5 shrink-0 text-ink-400" /> Plan extended the moment the payment is confirmed. Receipt in Billing.</li>
                </ul>
              </div>
            )}
            {workspace?.status === "trialing" && (
              <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">Paying now ends your free trial and starts your paid period today.</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function BillingCheckout() {
  return <Suspense fallback={null}><CheckoutPage /></Suspense>;
}
