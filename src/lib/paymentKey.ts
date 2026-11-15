"use client";
import { useEffect, useState } from "react";

/** One key per payment attempt. The server records a payment once per key,
 * so a double click, a retry after a timeout, or a resent request can't pay
 * twice (apps/core/payments.py). Make a new key each time a pay dialog opens;
 * keep it for retries of that same attempt. */
export function newPaymentKey(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch { /* fall through */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/** A key that changes whenever `attempt` changes to a new truthy value (e.g. the dialog opening). */
export function usePaymentKey(attempt: unknown): string {
  const [key, setKey] = useState(newPaymentKey);
  useEffect(() => { if (attempt) setKey(newPaymentKey()); }, [attempt]);
  return key;
}
