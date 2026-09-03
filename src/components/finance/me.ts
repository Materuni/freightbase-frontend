import { api } from "@/lib/api";
import { apiList } from "@/lib/collections";
import type { TeamMemberOption } from "./types";

/** `/auth/me/` does not return a user UUID. Resolve it from the team roster
 * by matching the signed-in email so self-service create can set `employee`. */
export async function resolveMyUserId(email: string | null): Promise<string | null> {
  if (!email) return null;
  const r = await api.get("/api/v1/auth/team/");
  const members = apiList<TeamMemberOption>(r.data);
  return members.find((m) => m.email === email)?.user_id ?? null;
}
