import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Calendar, MapPin, Users, Tag } from "lucide-react";
import { Event } from "../types";
import { getEventByIdApi } from "../api/events.api";
import { useAuth } from "../context/AuthContext";
import { BookModal } from "../components/BookModal";

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookedNotice, setBookedNotice] = useState(false);

  const fetchEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getEventByIdApi(Number(id));
      setEvent(data.event);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse rounded-3xl border border-slate-200 bg-white p-8">
        <div className="h-6 w-32 rounded bg-slate-200" />
        <div className="mt-4 h-8 w-2/3 rounded bg-slate-200" />
        <div className="mt-6 h-32 rounded bg-slate-100" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="font-medium text-rose-700">
          {error || "Event not found"}
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const eventDate = new Date(event.dateTime);
  const isPast = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  const handleBookClick = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setShowBookModal(true);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      {bookedNotice && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Booking confirmed! Check{" "}
          <Link to="/my-bookings" className="font-semibold underline">
            My Bookings
          </Link>{" "}
          to view or manage your tickets.
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
            <Tag className="h-3.5 w-3.5" />
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">
            Code: {event.eventCode}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold text-slate-900">
          {event.name}
        </h1>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xs font-medium uppercase text-slate-400">
                Date & Time
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                {eventDate.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xs font-medium uppercase text-slate-400">
                Venue
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                {event.venue}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 text-indigo-600" />
            <div>
              <p className="text-xs font-medium uppercase text-slate-400">
                Availability
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                {isSoldOut
                  ? "Sold Out"
                  : `${event.seatsAvailable} seats left`}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">Ticket Price</p>
            <p className="text-3xl font-extrabold text-slate-900">
              ${event.ticketPrice.toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={handleBookClick}
            className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 sm:w-auto"
          >
            {isPast
              ? "Event Has Ended"
              : isSoldOut
                ? "Sold Out"
                : "Book Tickets"}
          </button>
        </div>
      </div>

      {showBookModal && (
        <BookModal
          event={event}
          onClose={() => setShowBookModal(false)}
          onSuccess={() => {
            setShowBookModal(false);
            setBookedNotice(true);
            fetchEvent();
          }}
        />
      )}
    </div>
  );
}
