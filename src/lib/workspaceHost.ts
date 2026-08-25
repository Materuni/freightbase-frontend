import axios from "axios";
import { apexApiBase, subdomain } from "./tenant";

export type WorkspaceHostInfo = {
  found: boolean;
  subdomain?: string;
  workspace_domain?: string;
  tenant_name?: string;
};

/** Whether the current browser subdomain maps to an active workspace. */
export async function fetchWorkspaceHost(sub = subdomain()): Promise<WorkspaceHostInfo | null> {
  if (!sub) return null;
  const { data } = await axios.get<WorkspaceHostInfo>(`${apexApiBase()}/api/v1/auth/workspace-host/`, {
    params: { subdomain: sub },
  });
  return data;
}
