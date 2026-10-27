import { ArrowRight, Copy, QrCode, TicketCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../api/client.js";
import { EventRow } from "../components/EventCard.jsx";
import { Button, EmptyState, ErrorState, LoadingState, Notice, SectionHeading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { QRCodeSVG } from "qrcode.react";

export default function MyEventsPage() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");

  const load = () => {
    setLoading(true);
    setError(null);
    eventsApi.mine()
      .then((response) => setRegistrations(response.data || []))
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
      setMessage("Check-in token copied. Keep it handy for the event.");
    } catch {
      setMessage("Couldn’t copy the token. Select and copy it manually.");
    }
  };

  const cancel = async (eventId) => {
    setMessage("");
    try {
      const response = await eventsApi.cancel(eventId);
      setMessage(response.message || "Registration cancelled.");
      load();
    } catch (requestError) {
      setMessage(requestError.message);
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
      {message && <Notice variant={message.includes("cancelled") || message.includes("couldn’t") ? "error" : "success"} className="mb-5">{message}</Notice>}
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
                {registration.checkInToken && (
                  <Button variant="secondary" className="!px-4 !py-2.5" onClick={() => copyToken(registration.checkInToken)}>
                    <Copy size={14} />{copied === registration.checkInToken ? "Copied" : "Copy pass"}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
