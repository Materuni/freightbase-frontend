/**
 * Normalize API list responses before they reach array state.
 * Supports plain arrays plus common paginated/nested response envelopes.
 */
export function apiList<T = unknown>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (!value || typeof value !== "object") return [];

  const envelope = value as { results?: unknown; data?: unknown; items?: unknown };
  if (Array.isArray(envelope.results)) return envelope.results as T[];
  if (Array.isArray(envelope.data)) return envelope.data as T[];
  if (Array.isArray(envelope.items)) return envelope.items as T[];
  return [];
}

/** Return the first actual list without mistaking a summary object for one. */
export function firstApiList<T = unknown>(...values: unknown[]): T[] {
  for (const value of values) {
    const list = apiList<T>(value);
    if (list.length > 0 || Array.isArray(value)) return list;
    if (value && typeof value === "object") {
      const envelope = value as { results?: unknown; data?: unknown; items?: unknown };
      if (Array.isArray(envelope.results) || Array.isArray(envelope.data) || Array.isArray(envelope.items)) return list;
    }
  }
  return [];
}
