import { useState, FormEvent } from "react";
import { X, Ticket } from "lucide-react";
import { Event } from "../types";
import { createBookingApi } from "../api/bookings.api";

interface BookModalProps {
  event: Event;
  onClose: () => void;
  onSuccess: () => void;
}

export function BookModal({ event, onClose, onSuccess }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPrice = (event.ticketPrice * tickets).toFixed(2);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError("Please enter a whole number of at least 1 ticket.");
      return;
    }

    if (tickets > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats are available.`);
      return;
    }

    setLoading(true);
    try {
      await createBookingApi(event.id, tickets);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Ticket className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Book Tickets</h2>
              <p className="text-sm text-slate-500">{event.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="ticket-count"
              className="block text-sm font-medium text-slate-700"
            >
              Number of Tickets (Max {event.seatsAvailable})
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-600">
              ${event.ticketPrice.toFixed(2)} × {tickets || 0}
            </span>
            <span className="text-lg font-bold text-slate-900">
              Total: ${totalPrice}
            </span>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Booking..." : "Confirm Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
