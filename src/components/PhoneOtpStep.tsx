"use client";

import { Field } from "@/components/primitives";
import { IconCheck } from "@/components/icons";

/** Loosely valid TZ mobile — backend normalizes to +255XXXXXXXXX. */
export function isPlausibleTzPhone(phone: string): boolean {
  const p = phone.replace(/\s/g, "");
  return /^(\+2550?\d{9}|0\d{9}|255\d{9})$/.test(p);
}

export interface PhoneOtpStepProps {
  phone: string;
  onPhoneChange: (phone: string) => void;
  verified: boolean;
  otpSent: boolean;
  code: string;
  onCodeChange: (code: string) => void;
  countdown: number;
  onSendOtp: () => void;
  onVerify: () => void;
  busy: boolean;
}

export function PhoneOtpStep({
  phone,
  onPhoneChange,
  verified,
  otpSent,
  code,
  onCodeChange,
  countdown,
  onSendOtp,
  onVerify,
  busy,
}: PhoneOtpStepProps) {
  if (verified) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-700">
        <IconCheck className="h-6 w-6 shrink-0" />
        <div>
          <p className="text-sm font-semibold">Phone verified</p>
          <p className="text-xs opacity-90">{phone}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 rounded-xl border border-ink-100 bg-ink-50/50 p-5">
      <Field
        label="Phone number"
        name="phone"
        type="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder="+255712345678 or 0712345678"
        hint="Tanzanian mobile only. We'll send a 6-digit verification code."
        required
        autoFocus
      />

      {!otpSent ? (
        <button
          type="button"
          onClick={onSendOtp}
          disabled={busy || !isPlausibleTzPhone(phone)}
          className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Sending…" : "Send verification code"}
        </button>
      ) : (
        <div className="space-y-4">
          <Field
            label="6-digit code"
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => onCodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            maxLength={6}
            required
          />
          <div className="flex items-center justify-between text-xs text-ink-500">
            <span>Didn&apos;t receive the code?</span>
            <button
              type="button"
              onClick={onSendOtp}
              disabled={countdown > 0 || busy}
              className="font-medium text-brand-600 hover:underline disabled:opacity-50"
            >
              {countdown > 0 ? `Resend (${countdown}s)` : "Resend code"}
            </button>
          </div>
          <button
            type="button"
            onClick={onVerify}
            disabled={busy || code.length !== 6}
            className="w-full rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Verifying…" : "Verify phone"}
          </button>
        </div>
      )}
    </div>
  );
}
