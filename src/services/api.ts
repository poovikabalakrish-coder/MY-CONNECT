import axios from "axios";
// Set VITE_API_BASE_URL to the Laravel host, without /api. No URL means demo mode.
export const apiConfigured = Boolean(import.meta.env["VITE_API_BASE_URL"]);
export const api = axios.create({
  baseURL: import.meta.env["VITE_API_BASE_URL"] || undefined,
  timeout: 15000,
  headers: { Accept: "application/json" },
});
export function setApiToken(token: string | null) {
  if (token) api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  else delete api.defaults.headers.common["Authorization"];
}
export async function request<T>(
  method: "get" | "post" | "put" | "delete",
  path: string,
  data?: unknown,
): Promise<T> {
  const response = await api.request<T>({ method, url: `/api${path}`, data });
  return response.data;
}
export const endpoints = {
  login: "/login",
  me: "/me",
  dashboard: "/dashboard",
  branches: "/branches",
  employees: "/employees",
  teams: "/teams",
  leads: "/leads",
  calls: "/calls",
  "follow-ups": "/follow-ups",
} as const;
