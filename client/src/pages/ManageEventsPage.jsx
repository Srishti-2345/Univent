import {
  AlertTriangle,
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronDown,
  CircleAlert,
  Download,
  MapPin,
  RotateCcw,
  Trash2,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { clubsApi, downloadBlob, eventsApi } from "../api/client.js";
import EventFinancesPanel from "../components/EventFinancesPanel.jsx";
import EventOperatorsPanel from "../components/EventOperatorsPanel.jsx";
import EventVolunteersPanel from "../components/EventVolunteersPanel.jsx";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Notice,
  SectionHeading,
} from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/$/, "");

const initialForm = () => {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  return {
    title: "",
    description: "",
    date: new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16),
    location: "",
    capacity: 80,
    clubId: "",
  };
};

export default function ManageEventsPage() {
  const { user, token } = useAuth();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [attendance, setAttendance] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [eventFeedback, setEventFeedback] = useState({ averageRating: null, feedback: [] });
  const [exportingAttendees, setExportingAttendees] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationCounts, setNotificationCounts] = useState({});
  const [retryingNotificationId, setRetryingNotificationId] = useState("");
  const [detailsError, setDetailsError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState(initialForm);
  const [poster, setPoster] = useState(null);
  const [posterPreview, setPosterPreview] = useState("");
  const [eventPosterUrl, setEventPosterUrl] = useState("");
  const [eventPosterLoading, setEventPosterLoading] = useState(false);
  const [eventPosterError, setEventPosterError] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);

    Promise.all([eventsApi.managed(), clubsApi.list()])
      .then(([eventResponse, clubResponse]) => {
        const managed = eventResponse.data || [];
        const availableClubs = clubResponse.data || [];

        setEvents(managed);
        setClubs(availableClubs);

        setForm((current) => ({
          ...current,
          clubId: current.clubId || availableClubs[0]?._id || "",
        }));

        setSelectedId((current) =>
          managed.some((event) => String(event._id) === String(current))
            ? current
            : managed[0]?._id || "",
        );
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (["club_admin", "super_admin"].includes(user?.role)) load();
    else setLoading(false);
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!poster) {
      setPosterPreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(poster);
    setPosterPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [poster]);

  const loadDetails = () => {
    if (!selectedId) {
      setAttendance(null);
      setAttendees([]);
      setEventFeedback({ averageRating: null, feedback: [] });
      setNotifications([]);
      setNotificationCounts({});
      setDetailsLoading(false);
      return Promise.resolve();
    }

    setDetailsLoading(true);
    setDetailsError(null);

    return Promise.all([
      eventsApi.attendance(selectedId),
      eventsApi.attendees(selectedId),
      eventsApi.notifications(selectedId),
      eventsApi.feedback(selectedId),
    ])
      .then(([attendanceResponse, attendeesResponse, notificationResponse, feedbackResponse]) => {
        setAttendance(attendanceResponse.data);
        setAttendees(attendeesResponse.data || []);
        setNotifications(notificationResponse.data?.notifications || []);
        setNotificationCounts(notificationResponse.data?.counts || {});
        setEventFeedback({
          ...(feedbackResponse.data || { averageRating: null, feedback: [] }),
          count: feedbackResponse.count || 0,
        });
      })
      .catch((requestError) => setDetailsError(requestError))
      .finally(() => setDetailsLoading(false));
  };

  useEffect(() => {
    loadDetails();
  }, [selectedId, events]);

  const selectedEvent = events.find(
    (event) => String(event._id) === String(selectedId),
  );

  // Load the event poster using the authenticated request.
  // This also allows administrators to view draft posters.
  useEffect(() => {
    const hasPoster =
      selectedEvent?.cover || selectedEvent?.coverAsset?.objectKey;

    if (!selectedEvent || !hasPoster) {
      setEventPosterUrl("");
      setEventPosterLoading(false);
      setEventPosterError(false);
      return;
    }

    let active = true;
    let objectUrl = "";

    setEventPosterUrl("");
    setEventPosterLoading(true);
    setEventPosterError(false);

    fetch(
      `${API_BASE_URL}/events/${selectedEvent._id}/cover`,
      {
        method: "GET",
        cache: "no-store",
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      },
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load event poster");
        }

        return response.blob();
      })
      .then((blob) => {
        if (!active) return;

        objectUrl = URL.createObjectURL(blob);
        setEventPosterUrl(objectUrl);
      })
      .catch(() => {
        if (active) setEventPosterError(true);
      })
      .finally(() => {
        if (active) setEventPosterLoading(false);
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    selectedEvent?._id,
    selectedEvent?.cover,
    selectedEvent?.coverAsset?.objectKey,
    token,
  ]);

  const clubFor = (clubId) =>
    clubs.find((club) => String(club._id) === String(clubId));

  const totalRegistered = useMemo(
    () =>
      events.reduce((sum, event) => sum + (event.registrationCount || 0), 0),
    [events],
  );

  const totalCapacity = useMemo(
    () => events.reduce((sum, event) => sum + (event.capacity || 0), 0),
    [events],
  );

  const createEvent = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      // Step 1: Create the event.
      const response = await eventsApi.create({
        ...form,
        date: new Date(form.date).toISOString(),
        capacity: Number(form.capacity),
        ...(user.role === "super_admin" ? { clubId: form.clubId } : {}),
      });

      // Step 2: Upload the poster if one was selected.
      if (poster) {
        const formData = new FormData();
        formData.append("poster", poster);

        try {
          await eventsApi.uploadCover(response.data._id, formData);
          setMessage("Event created and poster uploaded successfully.");
        } catch (uploadError) {
          setMessage(
            `Event created, but poster upload failed: ${uploadError.message}`,
          );
        }
      } else {
        setMessage(
          response.message || "Draft created. Publish it when you’re ready.",
        );
      }

      // Step 3: Reset the form.
      setForm(initialForm());
      setPoster(null);
      setFormOpen(false);
      load();
    } catch (requestError) {
      setMessage(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const publish = async (eventId) => {
    setMessage("");

    try {
      const response = await eventsApi.publish(eventId);
      setMessage(response.message || "Event published.");
      load();
    } catch (requestError) {
      setMessage(requestError.message);
    }
  };

  const deleteEvent = async () => {
    if (!eventToDelete) return;

    setDeleting(true);
    setMessage("");

    try {
      const response = await eventsApi.delete(eventToDelete._id);

      setEvents((current) =>
        current.filter(
          (event) => String(event._id) !== String(eventToDelete._id),
        ),
      );

      setSelectedId((current) =>
        String(current) === String(eventToDelete._id) ? "" : current,
      );

      setAttendance(null);
      setAttendees([]);
      setMessage(response.message || `"${eventToDelete.title}" was deleted.`);
      setEventToDelete(null);
    } catch (requestError) {
      setMessage(requestError.message);
      setEventToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const retryNotification = async (notificationId) => {
    if (!selectedId) return;
    setRetryingNotificationId(notificationId);
    setMessage("");
    try {
      const response = await eventsApi.retryNotification(selectedId, notificationId);
      setMessage(response.message || "Notification queued for retry.");
      await loadDetails();
    } catch (requestError) {
      setMessage(requestError.message);
    } finally {
      setRetryingNotificationId("");
    }
  };

  const exportAttendees = async () => {
    if (!selectedId) return;
    setExportingAttendees(true);
    setMessage("");
    try {
      const csv = await eventsApi.exportAttendees(selectedId);
      downloadBlob(csv, `event-attendees-${selectedId}.csv`);
      setMessage("Attendee CSV exported.");
    } catch (requestError) {
      setMessage(requestError.message);
    } finally {
      setExportingAttendees(false);
    }
  };

  if (!user)
    return (
      <EmptyState
        title="Your club’s next big thing starts here."
        description="Sign in with a club administrator account to create an event and welcome people in."
        action={
          <Link to="/auth" className="font-semibold underline">
            Sign in
          </Link>
        }
      />
    );

  if (!["club_admin", "super_admin"].includes(user.role))
    return (
      <EmptyState
        title="This space is for event teams."
        description="Student accounts can discover events and manage their own registrations."
        action={
          <Link to="/explore" className="font-semibold underline">
            Explore campus events
          </Link>
        }
      />
    );

  return (
    <div>
      <SectionHeading
        eyebrow={
          user.role === "super_admin"
            ? "Platform overview"
            : "Your club, your people"
        }
        title="Event studio"
        description="Create the gathering. We’ll take care of the list at the door."
        action={
          <Button onClick={() => setFormOpen(true)}>
            <CalendarPlus size={17} />
            Create event
          </Button>
        }
      />

      {message && (
        <Notice
          variant={
            /published|created|deleted|queued|retry|exported/i.test(message)
              ? "success"
              : "error"
          }
          className="mb-5"
        >
          {message}
        </Notice>
      )}

      {loading ? (
        <LoadingState label="Loading your events..." />
      ) : error ? (
        <ErrorState error={error} onRetry={load} />
      ) : (
        <>
          <div className="mb-7 grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Your events"
              value={events.length}
              icon={<CalendarPlus size={18} />}
            />
            <StatCard
              label="People signed up"
              value={totalRegistered}
              icon={<Users size={18} />}
            />
            <StatCard
              label="Open places"
              value={Math.max(0, totalCapacity - totalRegistered)}
              icon={<MapPin size={18} />}
            />
          </div>

          {!events.length ? (
            <EmptyState
              title="No events on the calendar yet."
              description="Make the first one. Your next community moment is just a few details away."
              action={
                <Button onClick={() => setFormOpen(true)}>
                  <CalendarPlus size={16} />
                  Create your first event
                </Button>
              }
            />
          ) : (
            <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold">
                    Your event list
                  </h2>
                  <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-muted">
                    {events.length} total
                  </span>
                </div>

                <div className="space-y-3">
                  {events.map((event) => (
                    <div
                      key={event._id}
                      className={`overflow-hidden rounded-3xl border transition ${String(selectedId) === String(event._id) ? "border-ink/35 bg-white shadow-sm" : "border-line bg-white"}`}
                    >
                      <button
                        onClick={() => setSelectedId(event._id)}
                        className="flex w-full items-center gap-3 p-4 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-ink">
                            {event.title}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {event.registrationCount || 0} registered ·{" "}
                            {event.visibility === "published"
                              ? "Published"
                              : "Draft"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide ${event.visibility === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}
                        >
                          {event.visibility || "draft"}
                        </span>

                        <ChevronDown size={16} className="text-muted" />
                      </button>

                      {event.visibility !== "published" && (
                        <div className="flex justify-between border-t border-line px-4 py-3">
                          <button
                            onClick={() => publish(event._id)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:underline"
                          >
                            Publish event <ArrowUpRight size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {selectedEvent && (
                <section className="rounded-[1.7rem] border border-line bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                        Attendance overview
                      </p>

                      <h2 className="mt-2 font-display text-2xl font-semibold">
                        {selectedEvent.title}
                      </h2>

                      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                        <MapPin size={14} />
                        {selectedEvent.location} ·{" "}
                        {clubFor(selectedEvent.clubId)?.name || "Your club"}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        onClick={() => setEventToDelete(selectedEvent)}
                        className="inline-flex size-9 items-center justify-center rounded-full border border-rose-200 text-rose-700 transition hover:bg-rose-50"
                        aria-label={`Delete ${selectedEvent.title}`}
                        title="Delete event"
                      >
                        <Trash2 size={16} />
                      </button>

                      <Link
                        to="/check-in"
                        className="inline-flex items-center gap-2 rounded-full bg-lime/50 px-4 py-2.5 text-xs font-bold text-ink"
                      >
                        Open check-in desk <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>

                  {(selectedEvent.cover ||
                    selectedEvent.coverAsset?.objectKey) && (
                    <div className="mt-5">
                      <p className="mb-2 text-xs font-semibold text-muted">
                        EVENT POSTER
                      </p>

                      {eventPosterLoading && (
                        <p className="text-xs text-muted">
                          Loading poster...
                        </p>
                      )}

                      {eventPosterError && (
                        <p className="text-xs text-muted">
                          Poster could not be loaded.
                        </p>
                      )}

                      {eventPosterUrl && (
                        <img
                          src={eventPosterUrl}
                          alt={`${selectedEvent.title} poster`}
                          className="max-h-72 w-full rounded-2xl border border-line object-contain"
                        />
                      )}
                    </div>
                  )}

                  {detailsLoading ? (
                    <LoadingState label="Counting attendance..." />
                  ) : detailsError ? (
                    <ErrorState error={detailsError} onRetry={loadDetails} />
                  ) : (
                    <>
                      <div className="mt-6 grid grid-cols-3 gap-2">
                        <SmallStat
                          label="Registered"
                          value={
                            attendance?.registered ??
                            selectedEvent.registrationCount ??
                            0
                          }
                        />
                        <SmallStat
                          label="Checked in"
                          value={attendance?.checkedIn ?? 0}
                        />
                        <SmallStat
                          label="Capacity"
                          value={attendance?.capacity ?? selectedEvent.capacity}
                        />
                      </div>

                      <div className="mt-7 flex items-center justify-between">
                        <h3 className="font-display text-lg font-semibold">
                          Attendee list
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted">{attendees.length} people</span>
                          <Button variant="secondary" className="!px-3 !py-2 text-xs" onClick={exportAttendees} disabled={exportingAttendees}>
                            <Download size={14} />{exportingAttendees ? "Exporting..." : "Export CSV"}
                          </Button>
                        </div>
                      </div>

                      {attendees.length ? (
                        <div className="mt-3 divide-y divide-line">
                          {attendees.map((attendee) => (
                            <div
                              key={attendee._id || attendee.id}
                              className="flex items-center gap-3 py-3"
                            >
                              <div className="avatar">
                                {attendee.userId?.name
                                  ?.slice(0, 1)
                                  .toUpperCase() || "A"}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold">
                                  {attendee.userId?.name || "Attendee"}
                                </p>
                                <p className="truncate text-xs text-muted">
                                  {attendee.userId?.rollNumber ||
                                    attendee.userId?.email}
                                </p>
                              </div>

                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${attendee.checkedInAt ? "bg-emerald-50 text-emerald-700" : "bg-paper text-muted"}`}
                              >
                                {attendee.checkedInAt && <Check size={12} />}
                                {attendee.checkedInAt
                                  ? "Checked in"
                                  : "Registered"}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">
                          Your first registration will appear here.
                        </p>
                      )}
                      <div className="mt-8 border-t border-line pt-6">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-display text-lg font-semibold">Event feedback</h3>
                            <p className="mt-1 text-xs text-muted">Ratings and comments are shown without attendee account details.</p>
                          </div>
                          <span className="rounded-full bg-lime/40 px-3 py-1.5 text-xs font-bold">
                            {eventFeedback.averageRating === null ? "No ratings" : `${eventFeedback.averageRating} / 5 · ${eventFeedback.count || 0}`}
                          </span>
                        </div>
                        {eventFeedback.feedback?.length ? (
                          <div className="mt-3 divide-y divide-line">
                            {eventFeedback.feedback.map((item) => (
                              <article key={item._id} className="py-3">
                                <p className="text-sm font-semibold text-ink">{item.rating} / 5</p>
                                {item.comment && <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted">{item.comment}</p>}
                                <p className="mt-1 text-[11px] text-muted">{new Date(item.createdAt).toLocaleDateString()}</p>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">No feedback submitted for this event yet.</p>
                        )}
                      </div>
                      <div className="mt-8 border-t border-line pt-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="font-display text-lg font-semibold">Email delivery</h3>
                            <p className="mt-1 text-xs text-muted">Recent confirmations, event updates, and reminders for this event.</p>
                          </div>
                          <div className="flex gap-2 text-xs font-semibold text-muted">
                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">{notificationCounts.sent || 0} sent</span>
                            <span className={`rounded-full px-3 py-1.5 ${(notificationCounts.failed || 0) ? "bg-rose-50 text-rose-700" : "bg-paper"}`}>{notificationCounts.failed || 0} failed</span>
                          </div>
                        </div>
                        {notifications.length ? (
                          <div className="mt-3 divide-y divide-line">
                            {notifications.map((notification) => (
                              <div key={notification._id} className="flex flex-wrap items-center gap-3 py-3">
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-ink">
                                    {notification.type === "registration_confirmation" ? "Registration confirmation" : notification.type === "event_reminder" ? "24-hour reminder" : "Event update"}
                                  </p>
                                  <p className="mt-1 text-xs text-muted">
                                    {notification.status} · {notification.attempts} attempt{notification.attempts === 1 ? "" : "s"}
                                    {notification.lastError ? ` · ${notification.lastError}` : ""}
                                  </p>
                                </div>
                                {notification.status === "failed" && (
                                  <button
                                    onClick={() => retryNotification(notification._id)}
                                    disabled={retryingNotificationId === notification._id}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-xs font-bold text-ink hover:bg-paper disabled:opacity-50"
                                  >
                                    <RotateCcw size={13} />{retryingNotificationId === notification._id ? "Retrying" : "Retry"}
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">No notification jobs for this event yet.</p>
                        )}
                      </div>

                      <EventOperatorsPanel eventId={selectedId} attendees={attendees} />
                      <EventVolunteersPanel eventId={selectedId} attendees={attendees} />
                      <EventFinancesPanel eventId={selectedId} />
                    </>
                  )}
                </section>
              )}
            </div>
          )}
        </>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => !busy && setFormOpen(false)}
        >
          <section
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[1.8rem] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.17em] text-muted">
                  New event
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold">
                  Start with the basics.
                </h2>
              </div>

              <button
                onClick={() => !busy && setFormOpen(false)}
                aria-label="Close event form"
                disabled={busy}
                className="rounded-full bg-paper p-2 text-muted"
              >
                <CircleAlert size={18} />
              </button>
            </div>

            <form onSubmit={createEvent} className="space-y-4">
              <FormField label="Event name">
                <input
                  required
                  maxLength={160}
                  className="form-input"
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="What are we getting together for?"
                />
              </FormField>

              <FormField label="A little about it">
                <textarea
                  required
                  rows={3}
                  className="form-input resize-y"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Give people a reason to show up."
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Date and time">
                  <input
                    required
                    type="datetime-local"
                    className="form-input"
                    value={form.date}
                    onChange={(event) =>
                      setForm({ ...form, date: event.target.value })
                    }
                  />
                </FormField>

                <FormField label="Capacity">
                  <input
                    required
                    min="1"
                    step="1"
                    type="number"
                    className="form-input"
                    value={form.capacity}
                    onChange={(event) =>
                      setForm({ ...form, capacity: event.target.value })
                    }
                  />
                </FormField>
              </div>

              <FormField label="Where">
                <input
                  required
                  className="form-input"
                  value={form.location}
                  onChange={(event) =>
                    setForm({ ...form, location: event.target.value })
                  }
                  placeholder="Building, room or outdoor spot"
                />
              </FormField>

              <FormField label="Event poster (optional)">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="form-input"
                  onChange={(event) =>
                    setPoster(event.target.files?.[0] || null)
                  }
                />

                <p className="text-xs font-normal text-muted">
                  JPEG, PNG or WebP. Maximum size: 5 MB.
                </p>
              </FormField>

              {posterPreview && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink">
                    Poster preview
                  </p>

                  <img
                    src={posterPreview}
                    alt="Selected event poster preview"
                    className="max-h-64 w-full rounded-2xl border border-line object-contain"
                  />

                  <button
                    type="button"
                    onClick={() => setPoster(null)}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Remove selected poster
                  </button>
                </div>
              )}

              {user.role === "super_admin" && (
                <FormField label="Event club">
                  <select
                    required
                    className="form-input"
                    value={form.clubId}
                    onChange={(event) =>
                      setForm({ ...form, clubId: event.target.value })
                    }
                  >
                    <option value="" disabled>
                      Select an active club
                    </option>
                    {clubs.map((club) => (
                      <option key={club._id} value={club._id}>
                        {club.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              )}

              {user.role === "super_admin" && (
                <p className="rounded-xl bg-paper p-3 text-xs leading-5 text-muted">
                  New events use your default club. The server requires an
                  active club assignment.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => setFormOpen(false)}
                >
                  Not now
                </Button>

                <Button
                  type="submit"
                  disabled={
                    busy ||
                    Number(form.capacity) < 1 ||
                    Number(form.capacity) % 1 !== 0
                  }
                >
                  {busy ? "Creating..." : "Save as draft"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {eventToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => !deleting && setEventToDelete(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-event-title"
            className="w-full max-w-md rounded-[1.8rem] bg-white p-6 shadow-2xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-700">
              <AlertTriangle size={22} />
            </div>

            <h2
              id="delete-event-title"
              className="mt-5 font-display text-2xl font-semibold"
            >
              Delete this event?
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted">
              <span className="font-semibold text-ink">
                {eventToDelete.title}
              </span>{" "}
              will be permanently removed. Events with registrations cannot be
              deleted; the server will reject those requests.
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={deleting}
                onClick={() => setEventToDelete(null)}
              >
                Keep event
              </Button>

              <Button
                variant="danger"
                disabled={deleting}
                onClick={deleteEvent}
              >
                {deleting ? "Deleting..." : "Delete event"}
                <Trash2 size={15} />
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-5">
      <div className="flex items-center justify-between text-muted">
        <span className="text-xs font-semibold">{label}</span>
        {icon}
      </div>
      <p className="mt-4 font-display text-3xl font-semibold">{value}</p>
    </div>
  );
}

function SmallStat({ label, value }) {
  return (
    <div className="rounded-2xl bg-paper p-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-xl font-semibold">{value}</p>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <label className="block space-y-2 text-xs font-semibold text-ink">
      {label}
      {children}
    </label>
  );
}
