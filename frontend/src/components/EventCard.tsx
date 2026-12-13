import { Link } from "react-router-dom";
import { Calendar, MapPin, Users, ArrowRight } from "lucide-react";
import { Event } from "../types";

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const eventDate = new Date(event.dateTime);
  const isPast = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isBookDisabled = isPast || isSoldOut;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold capitalize text-indigo-700">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <Link
          to={`/events/${event.id}`}
          className="mt-3 block text-lg font-bold text-slate-900 transition hover:text-indigo-600"
        >
          {event.name}
        </Link>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {eventDate.toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}{" "}
              ·{" "}
              {eventDate.toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {isSoldOut ? (
                <span className="font-semibold text-rose-600">Sold out</span>
              ) : (
                `${event.seatsAvailable} seats available`
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="text-xs text-slate-500">Price</span>
          <p className="text-xl font-bold text-slate-900">
            ${event.ticketPrice.toFixed(2)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={isBookDisabled}
            onClick={() => onBook(event)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            {isPast ? "Ended" : isSoldOut ? "Sold Out" : "Book"}
          </button>
        </div>
      </div>
    </div>
  );
}
