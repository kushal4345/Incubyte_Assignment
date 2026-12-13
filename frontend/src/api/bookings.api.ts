import { apiRequest } from "./client";
import { Booking } from "../types";

export async function createBookingApi(
  eventId: number,
  tickets: number
): Promise<{ booking: Booking }> {
  return apiRequest<{ booking: Booking }>(`/api/events/${eventId}/book`, {
    method: "POST",
    body: JSON.stringify({ tickets }),
  });
}

export async function getMyBookingsApi(): Promise<{ bookings: Booking[] }> {
  return apiRequest<{ bookings: Booking[] }>("/api/bookings/my");
}

export async function cancelBookingApi(
  bookingId: number
): Promise<{ booking: Booking }> {
  return apiRequest<{ booking: Booking }>(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
  });
}
