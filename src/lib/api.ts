import axios from "axios";
import { apiBase } from "./tenant";
import { useAuth } from "./auth";
import { usePermissions } from "./permissions";

export const api = axios.create();

api.interceptors.request.use((config) => {
  config.baseURL = apiBase();
  const token = useAuth.getState().access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      useAuth.getState().logout();
      usePermissions.getState().clear();
      if (!location.pathname.startsWith("/login")) location.href = "/login";
    }
    if (error.response?.status === 403) {
      // The role/archetype that made a button visible may have changed
      // server-side mid-session (an Owner demoted this user while their tab
      // was open) — refresh so nav/gated UI catches up on the next render
      // instead of just leaving a stale-but-visible action around.
      usePermissions.getState().refresh();
    }
    return Promise.reject(error);
  }
);
