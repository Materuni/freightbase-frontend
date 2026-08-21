"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PageLoader } from "@/components/primitives";

function isInternalNav(anchor: HTMLAnchorElement, event: MouseEvent) {
  if (anchor.target && anchor.target !== "_self") return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return false;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  if (/^(https?:)?\/\//i.test(href)) return false;
  if (!href.startsWith("/")) return false;
  const nextPath = href.split("?")[0];
  if (nextPath === window.location.pathname && href === `${window.location.pathname}${window.location.search}`) {
    return false;
  }
  return true;
}

function labelForPath(path: string) {
  const p = path.split("?")[0];
  if (p.startsWith("/cash")) return "Opening cash requests…";
  if (p.startsWith("/trips")) return "Opening trips…";
  if (p.startsWith("/clearance")) return "Opening clearance…";
  if (p.startsWith("/clients")) return "Opening clients…";
  if (p.startsWith("/invoices")) return "Opening invoices…";
  if (p.startsWith("/bond")) return "Opening bond files…";
  if (p.startsWith("/vehicles") || p.startsWith("/drivers")) return "Opening fleet…";
  if (p.startsWith("/fuel")) return "Opening fuel…";
  if (p.startsWith("/letters")) return "Opening letters…";
  if (p.startsWith("/team")) return "Opening team…";
  if (p.startsWith("/finance")) return "Opening finance…";
  if (p.startsWith("/account")) return "Opening account…";
  if (p.startsWith("/dashboard")) return "Opening dashboard…";
  if (p.startsWith("/branches")) return "Opening branches…";
  if (p.startsWith("/settings")) return "Opening settings…";
  if (p.startsWith("/reports")) return "Opening reports…";
  if (p.startsWith("/billing")) return "Opening billing…";
  return "Loading…";
}

/** Centered mark over the main pane from in-app link click until the next page can show its own loader. */
export function RouteProgress() {
  const path = usePathname();
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState("Loading…");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stallTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function start(href: string) {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    if (stallTimer.current) {
      clearTimeout(stallTimer.current);
      stallTimer.current = null;
    }
    setLabel(labelForPath(href));
    setVisible(true);
    stallTimer.current = setTimeout(finish, 8000);
  }

  function finish() {
    if (stallTimer.current) {
      clearTimeout(stallTimer.current);
      stallTimer.current = null;
    }
    hideTimer.current = setTimeout(() => {
      setVisible(false);
      hideTimer.current = null;
    }, 280);
  }

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a || !isInternalNav(a, e)) return;
      start(a.getAttribute("href") || "/");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(finish, 120);
    return () => clearTimeout(t);
    // Hold the mark until the new route has had a chance to mount its own loader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  if (!visible) return null;
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-ink-50" aria-live="polite" aria-busy="true">
      <PageLoader fill={false} label={label} />
    </div>
  );
}
