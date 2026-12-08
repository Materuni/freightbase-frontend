/** Only root-relative app paths may be used for backend-supplied navigation. */
export function safeAppPath(value?: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value)) {
    return null;
  }
  // Resolve dot segments too: /..//example.com must not become //example.com.
  const base = "https://app.invalid";
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname.startsWith("//")) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}
