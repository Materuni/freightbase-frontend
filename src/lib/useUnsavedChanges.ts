"use client";

import { useCallback, useEffect } from "react";

const DEFAULT_MESSAGE = "Discard your unsaved changes?";

/** Protect a full-page form from refresh/close and provide a guarded cancel action. */
export function useUnsavedChanges(dirty: boolean, message = DEFAULT_MESSAGE) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return useCallback(() => !dirty || window.confirm(message), [dirty, message]);
}
