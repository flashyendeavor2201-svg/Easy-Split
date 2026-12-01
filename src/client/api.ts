import type { Dashboard } from "../shared/types";

// In production (Vercel) set VITE_API_URL to the Render backend, e.g. https://spliteasy-api.onrender.com
// Locally it stays empty, so requests go to /api and Vite proxies them to Express.
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/+$/, "");

export async function request(path: string, options?: RequestInit): Promise<Dashboard> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    throw new Error("Could not reach the server. If it was idle, it may be waking up — wait a few seconds and try again.");
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The server did not return JSON. Check the API address and that the backend is running.");
  }
  if (!response.ok) {
    const message =
      typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
        ? body.error
        : "The request could not be completed.";
    throw new Error(message);
  }
  return body as Dashboard;
}
