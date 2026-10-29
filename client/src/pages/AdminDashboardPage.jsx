import { ArrowRight, ArrowUpRight, CalendarCheck, CalendarPlus, Check, CircleHelp, ClipboardList, QrCode, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { clubsApi, eventsApi } from "../api/client.js";
import { formatEventDate, formatEventTime } from "../components/EventCard.jsx";
import { Button, EmptyState, ErrorState, LoadingState, SectionHeading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([eventsApi.managed(), clubsApi.list()])
      .then(async ([eventResponse, clubResponse]) => {
        const managed = eventResponse.data || [];
        const attendance = await Promise.all(managed.map((event) => (
          eventsApi.attendance(event._id).then((response) => response.data)
        )));
        setEvents(managed.map((event, index) => ({
          ...event,
          checkedInCount: attendance[index]?.checkedIn || 0,
        })));
        setClubs(clubResponse.data || []);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user?.id]);

  const clubFor = (id) => clubs.find((club) => String(club._id) === String(id));
  const registrations = useMemo(() => events.reduce((sum, event) => sum + (event.registrationCount || 0), 0), [events]);
  const checkedIn = useMemo(() => events.reduce((sum, event) => sum + (event.checkedInCount || 0), 0), [events]);
  const published = events.filter((event) => event.visibility === "published").length;
  const adminRole = user?.role === "super_admin" ? "Platform administrator" : "Club administrator";

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeading
        eyebrow={adminRole}
        title={`Welcome back, ${user?.name?.split(" ")[0] || "admin"}.`}
        description="Your event control room: plan what’s next, keep an eye on registrations, and welcome everyone at the door."
        action={<Link to="/manage"><Button><CalendarPlus size={17} />Create event</Button></Link>}
      />

      <div className="mb-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={<CalendarCheck size={18} />} label="Managed events" value={events.length} tone="green" />
        <Metric icon={<ArrowUpRight size={18} />} label="Published" value={published} tone="blue" />
        <Metric icon={<Users size={18} />} label="Registrations" value={registrations} tone="amber" />
        <Metric icon={<Check size={18} />} label="Checked in" value={checkedIn} tone="purple" />
      </div>

      <div className="mb-7 grid gap-4 md:grid-cols-3">
        <ActionCard to="/manage" icon={<ClipboardList size={20} />} title="Manage events" description="Create, publish, and review attendance." />
        <ActionCard to="/check-in" icon={<QrCode size={20} />} title="Check-in desk" description="Scan a guest’s QR pass or enter the token." />
        <ActionCard to="/account" icon={<CircleHelp size={20} />} title="Admin profile" description={`Signed in as ${adminRole.toLowerCase()}.`} />
      </div>

      <section className="rounded-[1.7rem] border border-line bg-white p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Your events</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">The latest from your team</h2>
          </div>
          <Link to="/manage" className="inline-flex items-center gap-2 text-sm font-bold hover:underline">Open event studio <ArrowRight size={16} /></Link>
        </div>
        {loading ? <LoadingState label="Loading the admin dashboard..." /> : error ? <ErrorState error={error} onRetry={load} /> : events.length ? (
          <div className="divide-y divide-line">
            {events.slice(0, 5).map((event) => (
              <div key={event._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lime/40 text-ink"><CalendarCheck size={19} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{event.title}</p>
                  <p className="mt-1 text-xs text-muted">{formatEventDate(event.date)} · {formatEventTime(event.date)} · {clubFor(event.clubId)?.name || "Your club"}</p>
                </div>
                <span className={`w-fit rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide ${event.visibility === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{event.visibility || "draft"}</span>
                <Link to="/manage" className="text-xs font-bold text-ink underline underline-offset-4">Manage</Link>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Your first event starts here." description="Create a draft, add a date and a place, then publish when you’re ready to welcome registrations." action={<Link to="/manage"><Button><CalendarPlus size={16} />Create your first event</Button></Link>} />
        )}
      </section>

      <p className="mt-5 text-xs leading-5 text-muted">
        Role access is enforced by the API as well as this interface. Event content is currently sample data; registrations and check-ins will use the server when events are switched to live API data.
      </p>
    </div>
  );
}

function Metric({ icon, label, value, tone }) {
  const colors = {
    green: "bg-[#eef5e5] text-[#456b39]",
    blue: "bg-[#eaf1f5] text-[#416579]",
    amber: "bg-[#f8f1e2] text-[#8c6b31]",
    purple: "bg-[#f0ecf7] text-[#71599b]",
  };
  return (
    <div className="rounded-3xl border border-line bg-white p-5">
      <div className={`grid size-10 place-items-center rounded-xl ${colors[tone]}`}>{icon}</div>
      <p className="mt-5 font-display text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-xs font-medium text-muted">{label}</p>
    </div>
  );
}

function ActionCard({ to, icon, title, description }) {
  return (
    <Link to={to} className="group rounded-3xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-sm">
      <div className="flex items-center justify-between">
        <span className="grid size-10 place-items-center rounded-xl bg-lime/40 text-ink">{icon}</span>
        <ArrowUpRight size={17} className="text-muted transition group-hover:rotate-45 group-hover:text-ink" />
      </div>
      <h2 className="mt-5 font-display text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
    </Link>
  );
}
