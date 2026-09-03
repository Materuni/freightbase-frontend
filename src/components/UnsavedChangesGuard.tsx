"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const MESSAGE = "You have unsaved changes. Are you sure you want to leave?";

/**
 * Protects edited full-page forms. Modal forms are guarded by Modal itself.
 * Forms used only for searching can opt out with data-unsaved-guard="off".
 */
export function UnsavedChangesGuard() {
  const pathname = usePathname();
  const dirty = useRef(false);

  useEffect(() => { dirty.current = false; }, [pathname]);

  useEffect(() => {
    const pageForm = (target: EventTarget | null) => {
      const element = target instanceof Element ? target : null;
      const form = element?.closest("[data-page-content] form") as HTMLFormElement | null;
      return form?.dataset.unsavedGuard === "off" ? null : form;
    };
    const markDirty = (event: Event) => { if (pageForm(event.target)) dirty.current = true; };
    const markSaved = (event: Event) => { if (pageForm(event.target)) dirty.current = false; };
    const protectLink = (event: MouseEvent) => {
      if (!dirty.current || event.defaultPrevented || event.button !== 0) return;
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target || !target.closest("[data-page-content]")) return;
      const href = target.getAttribute("href") || "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (!window.confirm(MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        dirty.current = false;
      }
    };
    const protectUnload = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };

    document.addEventListener("input", markDirty, true);
    document.addEventListener("change", markDirty, true);
    document.addEventListener("submit", markSaved, true);
    document.addEventListener("click", protectLink, true);
    window.addEventListener("beforeunload", protectUnload);
    return () => {
      document.removeEventListener("input", markDirty, true);
      document.removeEventListener("change", markDirty, true);
      document.removeEventListener("submit", markSaved, true);
      document.removeEventListener("click", protectLink, true);
      window.removeEventListener("beforeunload", protectUnload);
    };
  }, []);

  return null;
}
