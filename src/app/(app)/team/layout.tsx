"use client";
import { RequirePermission } from "@/components/RequirePermission";

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequirePermission when={(p) => p.isOwnerOrHOD}>
      {children}
    </RequirePermission>
  );
}
