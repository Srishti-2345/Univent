import { ArrowRight, Award, CalendarDays, Copy, MapPin, QrCode, TicketCheck, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { downloadBlob, eventsApi, volunteersApi } from "../api/client.js";
import { EventRow, formatEventDate, formatEventTime } from "../components/EventCard.jsx";
import { Button, EmptyState, ErrorState, LoadingState, Notice, SectionHeading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { QRCodeSVG } from "qrcode.react";

const dutyTone = (status) => {
  switch (status) {
    case "confirmed":
      return "bg-emerald-50 text-emerald-700";
    case "completed":
      return "bg-lime/50 text-ink";
    case "cancelled":
      return "bg-rose-50 text-rose-700";
    default:
      return "bg-paper text-muted";
  }
};

export default function MyEventsPage() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [copied, setCopied] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([eventsApi.mine(), volunteersApi.myDuties()])
      .then(([regResponse, dutiesResponse]) => {
        setRegistrations(regResponse.data || []);
        setDuties(dutiesResponse.data || []);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.role === "student") load();
    else setLoading(false);
  }, [user?.id, user?.role]);

  const copyToken = async (token) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(token);
      setNotice({ type: "success", text: "Check-in token copied. Keep it handy for the event." });
    } catch {
      setNotice({ type: "error", text: "Couldn’t copy the token. Select and copy it manually." });
    }
  };

  const cancel = async (eventId) => {
    setNotice(null);
    try {
      const response = await eventsApi.cancel(eventId);
      setNotice({ type: "success", text: response.message || "Registration cancelled." });
      load();
    } catch (requestError) {
      setNotice({ type: "error", text: requestError.message });
    }
  };

  const downloadCertificate = async (eventId) => {
    setNotice(null);
    setDownloadingId(eventId);
    try {
      const { blob, filename } = await eventsApi.downloadCertificate(eventId);
      downloadBlob(blob, filename || `UniVent_Certificate_${eventId}.pdf`);
      setNotice({ type: "success", text: "Certificate downloaded." });
    } catch (requestError) {
      setNotice({ type: "error", text: requestError.message || "Could not download certificate." });
    } finally {
      setDownloadingId("");
    }
  };

  if (!user) {
    return <EmptyState title="Your next campus story starts with a sign-in." description="Sign in to find your registrations, check-in passes, and attendance status in one place." action={<Link to="/auth" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">Sign in <ArrowRight size={16} /></Link>} />;
  }
  if (user.role !== "student") {
    return <EmptyState title="This is your student passbook." description="Switch to a student account to view event registrations. Event managers can head to their dashboard instead." action={<Link to="/manage" className="font-semibold underline">Go to event management</Link>} />;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeading eyebrow="Your campus calendar" title="My events" description="Your plans, all in one place. Your check-in pass is ready whenever you are." action={<span className="inline-flex items-center gap-2 rounded-full bg-lime/40 px-4 py-2.5 text-xs font-bold"><TicketCheck size={15} />{registrations.length} saved</span>} />
      {notice && <Notice variant={notice.type === "success" ? "success" : "error"} className="mb-5">{notice.text}</Notice>}
      {loading ? <LoadingState label="Gathering your event passes..." /> : error ? <ErrorState error={error} onRetry={load} /> : registrations.length === 0 ? (
        <EmptyState title="Your calendar is wide open." description="That’s not a bad place to start. Find an event that sounds like you and save a spot." action={<Link to="/explore" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">Explore events <ArrowRight size={16} /></Link>} />
      ) : (
        <div className="space-y-4">
          {registrations.filter((registration) => registration.event).map((registration) => (
            <article key={registration.id || registration._id} className="overflow-hidden rounded-[1.7rem] border border-line bg-white">
              <EventRow event={registration.event} statusLabel={registration.checkedInAt ? "Checked in" : "You’re going"} action={registration.checkedInAt ? null : <Button variant="ghost" className="self-start sm:self-auto" onClick={() => cancel(registration.event._id)}>Cancel</Button>} />
              <div className="flex flex-col gap-4 border-t border-line bg-paper/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex items-center gap-4">
                  {registration.checkInToken ? (
                    <div className="rounded-xl border border-line bg-white p-2" aria-label="Your event check-in QR code">
                      <QRCodeSVG value={registration.checkInToken} size={104} level="M" includeMargin />
                    </div>
                  ) : (
                    <span className="grid size-[120px] place-items-center rounded-xl border border-line bg-white text-muted"><QrCode size={30} /></span>
                  )}
                  <div>
                    <p className="text-xs font-bold text-ink">Your check-in QR pass</p>
                    <p className="mt-1 text-xs leading-5 text-muted">Show this QR code to the event team at the door.</p>
                    <p className="mt-2 break-all font-mono text-[11px] text-muted">{registration.checkInToken || "Token unavailable"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {registration.checkedInAt && (
                    <Button
                      variant="accent"
                      className="!px-4 !py-2.5"
                      disabled={downloadingId === registration.event._id}
                      onClick={() => downloadCertificate(registration.event._id)}
                    >
                      <Award size={15} />
                      {downloadingId === registration.event._id ? "Generating..." : "Download certificate"}
                    </Button>
                  )}
                  {registration.checkInToken && (
                    <Button variant="secondary" className="!px-4 !py-2.5" onClick={() => copyToken(registration.checkInToken)}>
                      <Copy size={14} />{copied === registration.checkInToken ? "Copied" : "Copy pass"}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && (
        <section className="mt-10 rounded-[1.7rem] border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Team roles</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-ink">My volunteer duties</h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-paper px-3.5 py-2 text-xs font-semibold text-muted">
              <UserCheck size={14} />{duties.length} assigned
            </span>
          </div>

          {duties.length ? (
            <div className="mt-4 divide-y divide-line">
              {duties.map((duty) => (
                <article key={duty._id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {duty.eventId ? (
                        <Link to={`/events/${duty.eventId._id}`} className="font-display text-base font-semibold text-ink hover:underline">
                          {duty.eventId.title}
                        </Link>
                      ) : (
                        <span className="font-display text-base font-semibold text-ink">Campus event</span>
                      )}
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${dutyTone(duty.status)}`}>
                        {duty.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink/90">{duty.roleTitle}</p>
                    {duty.taskDescription && <p className="mt-1 text-xs leading-5 text-muted">{duty.taskDescription}</p>}
                    {duty.eventId?.date && (
                      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><CalendarDays size={13} />{formatEventDate(duty.eventId.date)} · {formatEventTime(duty.eventId.date)}</span>
                        {duty.eventId.location && <span className="inline-flex items-center gap-1"><MapPin size={13} />{duty.eventId.location}</span>}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">
              You have no volunteer duties assigned yet.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
