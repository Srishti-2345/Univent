import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";
import { Link } from "react-router-dom";

export const formatEventDate = (date) => new Intl.DateTimeFormat("en", {
  weekday: "short",
  month: "short",
  day: "numeric",
}).format(new Date(date));

export const formatEventTime = (date) => new Intl.DateTimeFormat("en", {
  hour: "numeric",
  minute: "2-digit",
}).format(new Date(date));

export default function EventCard({ event, club }) {
  const spots = Math.max(0, event.capacity - (event.registrationCount || 0));
  return (
    <Link to={`/events/${event._id}`} className="group overflow-hidden rounded-[1.65rem] border border-line bg-white transition hover:-translate-y-1 hover:shadow-card">
      <div className="event-cover relative h-48 overflow-hidden bg-lime/50">
        {event.cover && (
          <img
            src={event.cover}
            alt=""
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            onError={(eventError) => { eventError.currentTarget.style.display = "none"; }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-ink backdrop-blur">
          {club?.category || "Campus life"}
        </span>
        <div className="absolute bottom-4 left-4 text-white">
          <p className="text-xs font-medium text-white/80">{formatEventDate(event.date)}</p>
          <p className="font-display text-lg font-semibold">{formatEventTime(event.date)}</p>
        </div>
        <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-lime text-ink transition group-hover:rotate-45">
          <ArrowUpRight size={19} />
        </span>
      </div>
      <div className="p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted">
          <span className="size-2 rounded-full bg-[#86a843]" />
          {club?.name || "Campus community"}
        </div>
        <h3 className="font-display text-xl font-semibold leading-tight text-ink">{event.title}</h3>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted">{event.description}</p>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><MapPin size={14} />{event.location}</span>
          <span className="inline-flex items-center gap-1.5"><Users size={14} />{spots} spots left</span>
        </div>
      </div>
    </Link>
  );
}

export function EventRow({ event, club, statusLabel, action }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 sm:flex-row sm:items-center">
      <div className="event-thumb h-28 shrink-0 rounded-2xl bg-lime/50 sm:w-36">
        {event.cover && <img src={event.cover} alt="" className="h-full w-full rounded-2xl object-cover" onError={(eventError) => { eventError.currentTarget.style.display = "none"; }} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{club?.name || "Campus community"}</p>
        <Link to={`/events/${event._id}`} className="font-display text-lg font-semibold text-ink hover:underline">{event.title}</Link>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><CalendarDays size={13} />{formatEventDate(event.date)} · {formatEventTime(event.date)}</span>
          <span className="inline-flex items-center gap-1"><MapPin size={13} />{event.location}</span>
        </p>
      </div>
      {statusLabel && <span className="w-fit rounded-full bg-lime/40 px-3 py-1.5 text-xs font-bold text-ink">{statusLabel}</span>}
      {action}
    </div>
  );
}
