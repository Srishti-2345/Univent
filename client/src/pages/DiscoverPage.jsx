import { ArrowRight, ArrowUpRight, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { clubsApi, eventsApi } from "../api/client.js";
import EventCard, { formatEventDate, formatEventTime } from "../components/EventCard.jsx";
import { Button, EmptyState, ErrorState, LoadingState, SectionHeading } from "../components/ui.jsx";

export default function DiscoverPage() {
  const [searchParams] = useSearchParams();
  const clubId = searchParams.get("clubId");
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Everything");
  const [selectedClub, setSelectedClub] = useState(clubId || "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const load = () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);
    const filters = {
      q: query.trim(),
      category: category === "Everything" ? "" : category,
      clubId: selectedClub,
      startDate,
      endDate,
    };
    Promise.all([eventsApi.list(filters), clubsApi.list()])
      .then(([eventResponse, clubResponse]) => {
        if (currentRequestId !== requestId.current) return;
        setEvents(eventResponse.data || []);
        setClubs(clubResponse.data || []);
      })
      .catch((requestError) => {
        if (currentRequestId === requestId.current) setError(requestError);
      })
      .finally(() => {
        if (currentRequestId === requestId.current) setLoading(false);
      });
  };

  useEffect(() => {
    const timer = window.setTimeout(load, query ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [query, category, selectedClub, startDate, endDate]);

  const clubFor = (clubId) => clubs.find((club) => String(club._id) === String(clubId));
  const categories = useMemo(() => ["Everything", ...new Set(clubs.map((club) => club.category).filter(Boolean))], [clubs]);
  const feature = events[0];
  const rest = events.slice(feature ? 1 : 0);

  return (
    <div className="space-y-11">
      {clubId && (
        <Link to="/clubs" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
          ← All clubs
        </Link>
      )}
      <section className="discover-hero relative overflow-hidden rounded-[2rem] bg-ink px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <div className="absolute -right-10 -top-20 size-72 rounded-full bg-lime/20 blur-3xl" />
        <div className="absolute -bottom-28 right-[28%] size-64 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/90 backdrop-blur">
            <Sparkles size={14} className="text-lime" /> THE CAMPUS IS YOURS
          </span>
          <h1 className="mt-6 max-w-xl font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{clubId ? `${clubs.find((club) => String(club._id) === String(clubId))?.name || "Your club"} events` : <>Find your next <span className="text-lime">campus moment.</span></>}</h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-white/70 sm:text-base">Good people. New interests. Stories you’ll bring up long after the semester ends.</p>
          <label className="mt-8 flex max-w-xl items-center gap-3 rounded-full bg-white px-4 py-2.5 text-ink shadow-lg sm:py-3">
            <Search size={19} className="shrink-0 text-muted" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-muted/70" placeholder="Try ‘music’, ‘makers’ or ‘outside’" aria-label="Search events" />
            <span className="hidden rounded-full bg-paper px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted sm:inline-flex">Search</span>
          </label>
        </div>
        <div className="absolute bottom-8 right-10 hidden rotate-6 rounded-[1.5rem] border border-white/20 bg-white/10 p-4 backdrop-blur lg:block">
          <p className="font-display text-4xl font-semibold text-lime">{events.length.toString().padStart(2, "0")}</p>
          <p className="mt-1 text-xs text-white/75">ways to make<br />this week yours</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-muted">Go where you’re curious</p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">Find your kind of thing</h2>
        </div>
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
          {categories.map((item) => (
            <button key={item} onClick={() => setCategory(item)} className={`shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold transition ${category === item ? "bg-ink text-white" : "border border-line bg-white text-muted hover:text-ink"}`}>{item}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-3">
        <label className="text-xs font-semibold text-muted">
          Club
          <select value={selectedClub} onChange={(event) => setSelectedClub(event.target.value)} className="form-input mt-2">
            <option value="">All clubs</option>
            {clubs.map((club) => <option key={club._id} value={club._id}>{club.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-muted">
          From
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="form-input mt-2" />
        </label>
        <label className="text-xs font-semibold text-muted">
          Through
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="form-input mt-2" />
        </label>
      </div>

      {loading ? <LoadingState label="Finding what’s happening on campus..." /> : error ? <ErrorState error={error} onRetry={load} /> : !events.length ? (
        <EmptyState title="Nothing on this list just yet." description="Try a different search or category. Your next favorite thing might be around the corner." />
      ) : (
        <>
          {feature && (
            <section className="grid overflow-hidden rounded-[2rem] border border-line bg-white lg:grid-cols-[1.1fr_.9fr]">
              <Link to={`/events/${feature._id}`} className="group relative min-h-[280px] overflow-hidden bg-lime/40 lg:min-h-[380px]">
                {feature.cover && <img src={feature.cover} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/10 to-transparent" />
                <div className="absolute left-5 top-5 rounded-full bg-lime px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-ink">Next up on campus</div>
                <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-white sm:bottom-8 sm:left-8">
                  <div>
                    <p className="text-sm font-semibold text-white/80">{formatEventDate(feature.date)} · {formatEventTime(feature.date)}</p>
                    <h2 className="mt-2 max-w-md font-display text-3xl font-semibold leading-tight sm:text-4xl">{feature.title}</h2>
                  </div>
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-ink transition group-hover:rotate-45"><ArrowUpRight size={22} /></span>
                </div>
              </Link>
              <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-10">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{clubFor(feature.clubId)?.name || "Campus community"}</p>
                <p className="mt-4 font-display text-2xl font-semibold leading-snug text-ink sm:text-3xl">{feature.description}</p>
                <div className="mt-6 flex items-center gap-3 text-sm text-muted">
                  <span className="grid size-9 place-items-center rounded-full bg-lime/45 text-ink"><Sparkles size={16} /></span>
                  <span>{Math.max(0, feature.capacity - (feature.registrationCount || 0))} places still open</span>
                </div>
                <Link to={`/events/${feature._id}`} className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink/90">
                  Get the details <ArrowRight size={16} />
                </Link>
              </div>
            </section>
          )}

          <section>
            <SectionHeading eyebrow="Made for your in-between moments" title="More happening soon" description="A few good reasons to close your laptop and head out." action={<span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-muted">{events.length} events</span>} />
            {rest.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {rest.map((event) => <EventCard key={event._id} event={event} club={clubFor(event.clubId)} />)}
              </div>
            ) : (
              <div className="rounded-3xl border border-line bg-white px-6 py-8 text-sm text-muted">That’s all the events in this view. Try another category or explore all events.</div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
