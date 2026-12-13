import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Ticket, Calendar, MapPin, XCircle } from "lucide-react";
import { Booking } from "../types";
import { getMyBookingsApi, cancelBookingApi } from "../api/bookings.api";

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyBookingsApi();
      setBookings(data.bookings);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your bookings"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (bookingId: number) => {
    setError(null);
    setCancellingId(bookingId);
    try {
      await cancelBookingApi(bookingId);
      await fetchBookings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to cancel booking"
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            My Bookings
          </h1>
          <p className="text-sm text-slate-500">
            View your ticket reservations and manage upcoming cancellations
          </p>
        </div>
        <Link
          to="/"
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Ticket className="h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            No bookings yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and book your first ticket!
          </p>
          <Link
            to="/"
            className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventDate = booking.event
              ? new Date(booking.event.dateTime)
              : null;
            const hasStarted = eventDate
              ? eventDate.getTime() <= Date.now()
              : true;
            const canCancel = booking.status === "CONFIRMED" && !hasStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === "CONFIRMED"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      Booked on{" "}
                      {new Date(booking.bookedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {booking.event?.name || `Event #${booking.eventId}`}
                  </h3>

                  {booking.event && (
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {new Date(booking.event.dateTime).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {booking.event.venue}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">
                      {booking.tickets}{" "}
                      {booking.tickets === 1 ? "ticket" : "tickets"} × $
                      {booking.unitPrice.toFixed(2)}
                    </p>
                    <p className="text-xl font-bold text-slate-900">
                      ${booking.totalPrice.toFixed(2)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      <XCircle className="h-4 w-4" />
                      {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
