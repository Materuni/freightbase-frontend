"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/observability";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { reportError(error, { area: "global", reference: error.digest }); }, [error]);

  return (
    <html lang="en">
      <body>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, fontFamily: "system-ui, sans-serif", background: "#f6f8f8" }}>
          <section style={{ width: "100%", maxWidth: 480, padding: 32, borderRadius: 24, background: "white", textAlign: "center", boxShadow: "0 16px 50px rgba(10,31,38,.12)" }}>
            <h1 style={{ margin: 0, color: "#0a1f26", fontSize: 26 }}>Shehena needs a fresh start</h1>
            <p style={{ color: "#607078", lineHeight: 1.6 }}>Something unexpected interrupted the application. Your saved records have not been removed.</p>
            <button onClick={reset} style={{ border: 0, borderRadius: 12, padding: "11px 18px", background: "#125f66", color: "white", fontWeight: 700, cursor: "pointer" }}>Reload application</button>
          </section>
        </main>
      </body>
    </html>
  );
}
