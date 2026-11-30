import { getMockEventById, mockRequest } from "./mockData.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request(path, { method = "GET", body, signal } = {}) {
  const verb = method.toUpperCase();
  const route = path.split("?")[0];
  const serverOnlyRead = route === "/clubs"
  || route === "/events"
  || route === "/events/managed"
  || route === "/events/registrations/mine"
    || /^\/events\/[^/]+\/attendees$/.test(route)
    || /^\/events\/[^/]+\/attendance$/.test(route)
    || /^\/events\/[^/]+\/notifications$/.test(route);
  const objectId = route.match(/^\/events\/([a-f\d]{24})(?:\/.*)?$/i)?.[1];
  const liveEventDetail = Boolean(objectId);
  const mockUiRequest = verb === "GET"
    && (route === "/clubs" || route === "/events" || /^\/clubs\/[^/]+$/.test(route)
      || /^\/events\/[^/]+$/.test(route) && !liveEventDetail);

  if (mockUiRequest && !serverOnlyRead) {
    try {
      return await mockRequest(path, { method, body });
    } catch (error) {
      throw new ApiError(error.message || "Demo request failed", error.status || 0);
    }
  }

  const mockEventAction = /^\/events\/([^/]+)\/(?:registrations(?:\/me)?|feedback(?:\/mine)?)$/.exec(route);
  if (mockEventAction && !/^[a-f\d]{24}$/i.test(mockEventAction[1])) {
    const mockEvent = getMockEventById(mockEventAction[1]);
    if (!mockEvent) throw new ApiError("Unknown mock event", 404);

    const token = window.localStorage.getItem("univent-token");
    let liveResponse;
    try {
      liveResponse = await fetch(`${API_BASE_URL}/events`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal,
      });
    } catch (error) {
      throw new ApiError("Could not reach the Univent server. Check that the backend is running on port 3000.", 0);
    }
    const liveEventsPayload = await liveResponse.json().catch(() => null);
    if (!liveResponse.ok || !liveEventsPayload?.success) {
      throw new ApiError(liveEventsPayload?.message || `Request failed with status ${liveResponse.status}`, liveResponse.status);
    }
    const liveEvent = (liveEventsPayload.data || []).find((event) => event.title === mockEvent.title);
    if (!liveEvent) {
      throw new ApiError(`No server event is seeded for “${mockEvent.title}”. Run the server seed script first.`, 404);
    }
    path = path.replace(mockEventAction[1], liveEvent._id);
  }
const token = window.localStorage.getItem("univent-token");
let response;

try {
  const isFormData = body instanceof FormData;

  response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    signal,
    cache: "no-store",
    headers: {
      ...(body && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body
      ? { body: isFormData ? body : JSON.stringify(body) }
      : {}),
  });
} catch (error) {
  if (error.name === "AbortError") throw error;

  throw new ApiError(
    "Could not reach the Univent server. Check that the backend is running on port 3000.",
    0
  );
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

async function fetchBlob(path) {
  const token = window.localStorage.getItem("univent-token");
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Could not reach the Univent server. Check that the backend is running on port 3000.", 0);
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    if (response.status === 401) window.dispatchEvent(new Event("univent:session-expired"));
    throw new ApiError(payload?.message || `Request failed with status ${response.status}`, response.status);
  }
  const disposition = response.headers.get("content-disposition") || "";
  const match = /filename="?([^"]+)"?/i.exec(disposition);
  return {
    blob: await response.blob(),
    filename: match?.[1] || "",
  };
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export const eventsApi = {
  list: (filters = {}) => {
    const params = new URLSearchParams({ upcoming: "true" });
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    return request(`/events?${params.toString()}`);
  },
  get: (eventId) => request(`/events/${eventId}`),
  mine: () => request("/events/registrations/mine"),
  myPass: (eventId) => request(`/events/${eventId}/registrations/me/pass`),
  managed: () => request("/events/managed"),
  register: (eventId) => request(`/events/${eventId}/registrations`, { method: "POST", body: {} }),
  cancel: (eventId) => request(`/events/${eventId}/registrations/me`, { method: "DELETE" }),
  create: (event) => request("/events", { method: "POST", body: event }),
  uploadCover: (eventId, formData) =>
  request(`/events/${eventId}/cover`, {
    method: "POST",
    body: formData,
  }),
  publish: (eventId) => request(`/events/${eventId}/publish`, { method: "PATCH", body: {} }),
  delete: (eventId) => request(`/events/${eventId}`, { method: "DELETE" }),
  attendees: (eventId) => request(`/events/${eventId}/attendees`),
  feedback: (eventId) => request(`/events/${eventId}/feedback`),
  myFeedback: (eventId) => request(`/events/${eventId}/feedback/mine`),
  submitFeedback: (eventId, body) => request(`/events/${eventId}/feedback`, { method: "POST", body }),
  exportAttendees: async (eventId) => {
    const { blob } = await fetchBlob(`/events/${eventId}/attendees/export`);
    return blob;
  },
  downloadCertificate: (eventId) => fetchBlob(`/events/${eventId}/certificate`),
  attendance: (eventId) => request(`/events/${eventId}/attendance`),
  notifications: (eventId) => request(`/events/${eventId}/notifications?limit=100`),
  retryNotification: (eventId, notificationId) => request(`/events/${eventId}/notifications/${notificationId}/retry`, { method: "POST", body: {} }),
  checkIn: (checkInToken, eventId) => request("/events/registrations/check-in", {
    method: "POST",
    body: { checkInToken, ...(eventId ? { eventId } : {}) },
  }),
  lookupRegistrations: (eventId, q = "") => request(`/events/${eventId}/registrations/lookup?q=${encodeURIComponent(q)}`),
  checkInByRegistration: (eventId, registrationId) => request(`/events/${eventId}/registrations/${registrationId}/check-in`, { method: "POST", body: {} }),
};

export const operatorsApi = {
  listForEvent: (eventId) => request(`/events/${eventId}/operators`),
  assign: (eventId, body) => request(`/events/${eventId}/operators`, { method: "POST", body }),
  remove: (eventId, userId) => request(`/events/${eventId}/operators/${userId}`, { method: "DELETE" }),
  myEvents: () => request("/operators/my-events"),
};

export const volunteersApi = {
  listForEvent: (eventId) => request(`/volunteers/events/${eventId}`),
  assign: (eventId, body) => request(`/volunteers/events/${eventId}`, { method: "POST", body }),
  update: (volunteerId, body) => request(`/volunteers/${volunteerId}`, { method: "PATCH", body }),
  remove: (volunteerId) => request(`/volunteers/${volunteerId}`, { method: "DELETE" }),
  myDuties: () => request("/volunteers/my-duties"),
};

export const financesApi = {
  listForEvent: (eventId) => request(`/finances/events/${eventId}`),
  create: (eventId, body) => request(`/finances/events/${eventId}`, { method: "POST", body }),
  update: (entryId, body) => request(`/finances/${entryId}`, { method: "PATCH", body }),
  remove: (entryId) => request(`/finances/${entryId}`, { method: "DELETE" }),
};

export const auditApi = {
  list: (page = 1) => request(`/audit-logs?page=${page}&limit=50`),
};
