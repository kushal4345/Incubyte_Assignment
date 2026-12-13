import { apiRequest } from "./client";
import { Event, EventFilters, EventPayload } from "../types";

export async function listEventsApi(
  filters: EventFilters = {}
): Promise<{ events: Event[] }> {
  const params = new URLSearchParams();

  if (filters.name?.trim()) params.set("name", filters.name.trim());
  if (filters.venue?.trim()) params.set("venue", filters.venue.trim());
  if (filters.category?.trim()) params.set("category", filters.category.trim());
  if (filters.minPrice?.trim()) params.set("minPrice", filters.minPrice.trim());
  if (filters.maxPrice?.trim()) params.set("maxPrice", filters.maxPrice.trim());
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.upcoming === false) params.set("upcoming", "false");

  const query = params.toString();
  return apiRequest<{ events: Event[] }>(
    `/api/events${query ? `?${query}` : ""}`
  );
}

export async function getEventByIdApi(id: number): Promise<{ event: Event }> {
  return apiRequest<{ event: Event }>(`/api/events/${id}`);
}

export async function createEventApi(
  payload: EventPayload
): Promise<{ event: Event }> {
  return apiRequest<{ event: Event }>("/api/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateEventApi(
  id: number,
  payload: Partial<EventPayload>
): Promise<{ event: Event }> {
  return apiRequest<{ event: Event }>(`/api/events/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteEventApi(
  id: number
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/events/${id}`, {
    method: "DELETE",
  });
}

export async function addSeatsApi(
  id: number,
  seats: number
): Promise<{ event: Event }> {
  return apiRequest<{ event: Event }>(`/api/events/${id}/add-seats`, {
    method: "POST",
    body: JSON.stringify({ seats }),
  });
}
