import { mockRequest } from "./mockData.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request(path, { method = "GET", body, signal } = {}) {
  const isAuthenticationRequest = path.startsWith("/auth/") || path === "/users/profile";
  if (!isAuthenticationRequest) {
    try {
      return await mockRequest(path, { method, body });
    } catch (error) {
      throw new ApiError(error.message || "Demo request failed", error.status || 0);
    }
  }

  const token = window.localStorage.getItem("univent-token");
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Could not reach the Univent server. Check that the backend is running on port 3000.", 0);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const apiError = new ApiError(payload?.message || `Request failed with status ${response.status}`, response.status);
    if (response.status === 401) window.dispatchEvent(new Event("univent:session-expired"));
    throw apiError;
  }
  return payload;
}

export const authApi = {
  login: (credentials) => request("/auth/login", { method: "POST", body: credentials }),
  register: (details) => request("/auth/register", { method: "POST", body: details }),
  profile: () => request("/users/profile"),
};

export const clubsApi = {
  list: () => request("/clubs"),
  get: (clubId) => request(`/clubs/${clubId}`),
};

export const eventsApi = {
  list: () => request("/events?upcoming=true"),
  get: (eventId) => request(`/events/${eventId}`),
  mine: () => request("/events/registrations/mine"),
  managed: () => request("/events/managed"),
  register: (eventId) => request(`/events/${eventId}/registrations`, { method: "POST", body: {} }),
  cancel: (eventId) => request(`/events/${eventId}/registrations/me`, { method: "DELETE" }),
  create: (event) => request("/events", { method: "POST", body: event }),
  publish: (eventId) => request(`/events/${eventId}/publish`, { method: "PATCH", body: {} }),
  delete: (eventId) => request(`/events/${eventId}`, { method: "DELETE" }),
  attendees: (eventId) => request(`/events/${eventId}/attendees`),
  attendance: (eventId) => request(`/events/${eventId}/attendance`),
  checkIn: (checkInToken) => request("/events/registrations/check-in", { method: "POST", body: { checkInToken } }),
};
