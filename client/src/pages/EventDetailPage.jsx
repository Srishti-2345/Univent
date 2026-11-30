import { ArrowLeft, ArrowUpRight, Award, CalendarDays, Check, Clock3, MapPin, Share2, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { clubsApi, downloadBlob, eventsApi } from "../api/client.js";
import { formatEventDate, formatEventTime } from "../components/EventCard.jsx";
import { Button, EmptyState, ErrorState, LoadingState, Notice } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function EventDetailPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [club, setClub] = useState(null);
  const [registration, setRegistration] = useState(null);
  const [feedbackState, setFeedbackState] = useState(null);
  const [feedbackRating, setFeedbackRating] = useState("5");
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");

  const load = () => {
    setLoading(true);
    setError(null);
    const userRegistrations = user?.role === "student" ? eventsApi.mine() : Promise.resolve({ data: [] });
    const userFeedback = user?.role === "student" ? eventsApi.myFeedback(eventId) : Promise.resolve({ data: null });
    Promise.all([eventsApi.get(eventId), clubsApi.list(), userRegistrations, userFeedback])
      .then(([eventResponse, clubResponse, registrationsResponse, feedbackResponse]) => {
        const nextEvent = eventResponse.data;
        setEvent(nextEvent);
        setClub((clubResponse.data || []).find((item) => String(item._id) === String(nextEvent.clubId)) || null);
        setRegistration((registrationsResponse.data || []).find((item) => String(item.event?._id || item.eventId) === String(eventId)) || null);
        setFeedbackState(feedbackResponse.data);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [eventId, user?.id]);

  const joinEvent = async () => {
    if (!user) {
      navigate(`/auth?next=${encodeURIComponent(`/events/${eventId}`)}`);
      return;
    }
    if (user.role !== "student") {
      setNotice("Student accounts can register for events. Switch to a student account to join.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await eventsApi.register(eventId);
      setNotice(response.message || "You’re on the list. See you there!");
      load();
    } catch (requestError) {
      setNotice(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    setNotice("");
    try {
      const response = await eventsApi.cancel(eventId);
      setNotice(response.message || "Your spot has been released.");
      load();
    } catch (requestError) {
      setNotice(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNotice("Event link copied.");
    } catch {
      setNotice("Couldn’t copy the link. Copy the address from your browser instead.");
    }
  };

  const downloadCertificate = async () => {
    setDownloadingCert(true);
    setNotice("");
    try {
      const { blob, filename } = await eventsApi.downloadCertificate(eventId);
      downloadBlob(blob, filename || `UniVent_Certificate_${eventId}.pdf`);
      setNotice("Certificate downloaded.");
    } catch (requestError) {
      setNotice(requestError.message || "Could not download certificate.");
    } finally {
      setDownloadingCert(false);
    }
  };

  const submitFeedback = async (eventValue) => {
    eventValue.preventDefault();
    setFeedbackSaving(true);
    setFeedbackError("");
    try {
      const response = await eventsApi.submitFeedback(eventId, {
        rating: Number(feedbackRating),
        comment: feedbackComment,
      });
      setFeedbackState({ feedback: response.data, canSubmit: false });
    } catch (requestError) {
      setFeedbackError(requestError.message);
    } finally {
      setFeedbackSaving(false);
    }
  };

  if (loading) return <LoadingState label="Opening event details..." />;
  if (error) return <ErrorState error={error} onRetry={load} />;
  if (!event) return <EmptyState title="This event has wandered off." description="It may have ended or the link may be out of date." action={<Link to="/explore" className="font-semibold underline">Back to discover</Link>} />;

  const remaining = Math.max(0, event.capacity - (event.registrationCount || 0));
  const full = remaining === 0;
  const isUpcoming = event.status === "upcoming" && new Date(event.date) > new Date();

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/explore" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} />All events</Link>
      <div className="overflow-hidden rounded-[2rem] border border-line bg-white">
        <div className="detail-cover relative min-h-[300px] bg-ink sm:min-h-[430px]">
          {event.cover && <img src={event.cover} alt="" className="absolute inset-0 size-full object-cover" onError={(imageError) => { imageError.currentTarget.style.display = "none"; }} />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/10" />
          <button onClick={share} className="absolute right-5 top-5 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2.5 text-xs font-semibold text-ink backdrop-blur"><Share2 size={15} />Share</button>
          <div className="absolute bottom-7 left-6 right-6 max-w-4xl text-white sm:bottom-10 sm:left-10">
            <p className="mb-3 inline-flex rounded-full bg-lime px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink">{club?.category || "Campus event"}</p>
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">{event.title}</h1>
            <p className="mt-4 text-sm font-medium text-white/85">{club?.name || "Campus community"} <span className="mx-2 text-lime">·</span>{formatEventDate(event.date)}</p>
          </div>
        </div>

        <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_330px] lg:p-11">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">A good one to show up for.</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted sm:text-base">{event.description}</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-paper p-4">
                <CalendarDays size={18} className="text-ink" />
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">When</p>
                <p className="mt-1 text-sm font-semibold text-ink">{formatEventDate(event.date)}</p>
                <p className="mt-1 text-xs text-muted">{formatEventTime(event.date)}</p>
              </div>
              <div className="rounded-2xl bg-paper p-4">
                <MapPin size={18} className="text-ink" />
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">Where</p>
                <p className="mt-1 text-sm font-semibold text-ink">{event.location}</p>
                <p className="mt-1 text-xs text-muted">Meet us there</p>
              </div>
            </div>
            {registration?.checkedInAt && (
              <section className="mt-8 rounded-2xl border border-line bg-paper p-5">
                <h2 className="font-display text-xl font-semibold text-ink">How was the event?</h2>
                <p className="mt-1 text-sm text-muted">Feedback is available to attendees who checked in. One response per event.</p>
                {feedbackState?.feedback ? (
                  <div className="mt-4 rounded-xl bg-white p-4">
                    <p className="text-sm font-semibold text-ink">Thanks for sharing — {feedbackState.feedback.rating}/5</p>
                    {feedbackState.feedback.comment && <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">{feedbackState.feedback.comment}</p>}
                  </div>
                ) : feedbackState?.canSubmit ? (
                  <form onSubmit={submitFeedback} className="mt-4 space-y-3">
                    <label className="block text-xs font-semibold text-muted">
                      Rating
                      <select value={feedbackRating} onChange={(event) => setFeedbackRating(event.target.value)} className="form-input mt-2">
                        {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-muted">
                      Comment (optional)
                      <textarea value={feedbackComment} onChange={(event) => setFeedbackComment(event.target.value)} maxLength={1000} rows={3} className="form-input mt-2 resize-y" placeholder="What should the organizers know?" />
                    </label>
                    {feedbackError && <p className="text-sm text-rose-700" role="alert">{feedbackError}</p>}
                    <Button type="submit" disabled={feedbackSaving}>{feedbackSaving ? "Sending feedback..." : "Submit feedback"}</Button>
                  </form>
                ) : (
                  <p className="mt-3 text-sm text-muted">Feedback was already submitted for this event.</p>
                )}
              </section>
            )}
          </div>

          <aside className="h-fit rounded-[1.7rem] bg-paper p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Your next plan</p>
              <span className="grid size-10 place-items-center rounded-full bg-lime"><ArrowUpRight size={18} /></span>
            </div>
            <p className="mt-5 font-display text-3xl font-semibold text-ink">{remaining}</p>
            <p className="mt-1 text-sm text-muted">spots left · {event.registrationCount || 0} going</p>
            <div className="my-5 h-1.5 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (event.registrationCount / event.capacity) * 100)}%` }} />
            </div>
            {registration ? (
              <div>
                <Notice variant="success">You’re on the list! Your check-in pass is ready.</Notice>
                {registration.checkInToken && (
                  <div className="mt-4 flex flex-col items-center rounded-2xl border border-line bg-white p-4 text-center">
                    <QRCodeSVG value={registration.checkInToken} size={136} level="M" includeMargin />
                    <p className="mt-2 text-xs font-semibold text-ink">Show this QR pass at check-in</p>
                    <p className="mt-1 break-all font-mono text-[10px] text-muted">{registration.checkInToken}</p>
                  </div>
                )}
                <Link to="/my-events" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">View my pass <Check size={16} /></Link>
                {registration.checkedInAt && (
                  <Button variant="accent" disabled={downloadingCert} onClick={downloadCertificate} className="mt-2 w-full">
                    <Award size={16} />
                    {downloadingCert ? "Generating..." : "Download certificate"}
                  </Button>
                )}
                {!registration.checkedInAt && <Button variant="ghost" disabled={busy} onClick={cancel} className="mt-2 w-full">Cancel registration</Button>}
              </div>
            ) : (
              <Button disabled={busy || full || !isUpcoming} onClick={joinEvent} className="w-full">
                {busy ? "Saving your spot..." : full ? "Fully booked" : isUpcoming ? "Save me a spot" : "Registration closed"}
                {!full && isUpcoming && <ArrowUpRight size={17} />}
              </Button>
            )}
            {notice && <p className="mt-3 rounded-xl bg-white px-3 py-2.5 text-xs leading-5 text-muted" role="status">{notice}</p>}
            <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-xs text-muted">
              {registration?.checkedInAt ? <Check size={15} /> : <Clock3 size={15} />}
              {registration?.checkedInAt ? "You checked in. Have a great time!" : "Free to join · Registration takes a moment"}
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted"><Users size={14} />Capacity {event.capacity} attendees</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
