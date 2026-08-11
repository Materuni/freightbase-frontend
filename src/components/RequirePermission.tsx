"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePermissions } from "@/lib/permissions";

type Perm = ReturnType<typeof usePermissions.getState>;

interface RequirePermissionProps {
  children: React.ReactNode;
  /** Predicate over the current permission state, e.g. (p) => p.isOwnerOrAdmin */
  when: (p: Perm) => boolean;
  /** Route to redirect to when the check fails. */
  fallback?: string;
}

/**
 * Route-level permission guard (Thosmamis's PermissionGuard equivalent).
 * Fails closed: renders nothing until permission state has loaded, and
 * nothing while a redirect is in flight. Hides content by not rendering it
 * at all, not by disabling it — a hidden nav link alone doesn't stop direct
 * URL entry, this is what actually stops it. This is a UX convenience only:
 * the backend's own permission class on the underlying endpoint is the real
 * security boundary (see RULES.md §4).
 */
export function RequirePermission({ children, when, fallback = "/dashboard" }: RequirePermissionProps) {
  const perm = usePermissions();
  const router = useRouter();
  const allowed = perm.loaded && when(perm);

  useEffect(() => {
    if (perm.loaded && !when(perm)) router.replace(fallback);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perm.loaded, allowed, fallback]);

  if (!allowed) return null;
  return <>{children}</>;
}
