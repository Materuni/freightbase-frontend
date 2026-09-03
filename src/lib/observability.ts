export type ErrorContext = {
  area: string;
  reference?: string;
  status?: number;
  method?: string;
  path?: string;
  requestId?: string;
};

function referenceId() {
  return `SH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

/**
 * Central, privacy-conscious error reporting. If an endpoint is configured,
 * reports are sent with sendBeacon; otherwise they remain visible locally.
 */
export function reportError(error: unknown, context: ErrorContext) {
  const reference = context.reference || referenceId();
  const message = error instanceof Error ? error.message : "Unexpected application error";
  const payload = {
    ...context,
    reference,
    message,
    occurred_at: new Date().toISOString(),
    page: typeof window === "undefined" ? undefined : window.location.pathname,
  };

  console.error("Shehena application error", payload, error);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("shehena:error", { detail: payload }));
    const endpoint = process.env.NEXT_PUBLIC_ERROR_REPORTING_ENDPOINT;
    if (endpoint && navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, new Blob([JSON.stringify(payload)], { type: "application/json" }));
    }
  }
  return reference;
}
