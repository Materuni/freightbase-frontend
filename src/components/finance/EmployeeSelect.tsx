"use client";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import { SearchableSelect } from "@/components/SearchableSelect";
import type { TeamMemberOption } from "./types";

export function EmployeeSelect({
  label = "Employee",
  value,
  onChange,
  hint,
  excludeUserIds,
}: {
  label?: string;
  value: string;
  onChange: (userId: string) => void;
  hint?: string;
  excludeUserIds?: string[];
}) {
  const [members, setMembers] = useState<TeamMemberOption[]>([]);
  useEffect(() => {
    api.get("/api/v1/auth/team/").then((r) => setMembers(apiList(r.data))).catch(() => setMembers([]));
  }, []);
  const skip = new Set(excludeUserIds || []);
  const options = useMemo(
    () => members.filter((m) => m.user_id && !skip.has(m.user_id)).map((m) => ({
      value: m.user_id as string,
      label: m.display_name || m.email,
      description: m.email,
    })),
    [members, excludeUserIds],
  );
  return (
    <SearchableSelect
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      placeholder="Search team…"
      hint={hint}
    />
  );
}
