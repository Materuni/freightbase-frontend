import axios from "axios";
import { apiBase } from "./tenant";
import { useAuth } from "./auth";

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
      if (!location.pathname.startsWith("/login")) location.href = "/login";
    }
    return Promise.reject(error);
  }
);
