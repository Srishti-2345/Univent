import { ArrowRight, Check, CircleCheck, QrCode, ScanLine, Search, ShieldCheck, UserRoundCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi, operatorsApi } from "../api/client.js";
import QrCameraScanner from "../components/QrCameraScanner.jsx";
import { Button, EmptyState, ErrorState, LoadingState, Notice, SectionHeading } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function CheckInPage() {
  const { user } = useAuth();
  const isManager = ["club_admin", "super_admin"].includes(user?.role);
  const [events, setEvents] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [attendees, setAttendees] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [token, setToken] = useState("");
  const [lookupQuery, setLookupQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [listError, setListError] = useState(null);
  const [result, setResult] = useState(null);

  const loadEvents = () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const fetcher = isManager ? eventsApi.managed() : operatorsApi.myEvents();
    fetcher
      .then((response) => {
        const accessible = response.data || [];
        setEvents(accessible);
        setSelectedId((current) => accessible.some((event) => String(event._id) === String(current)) ? current : accessible[0]?._id || "");
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadEvents();
    else setLoading(false);
  }, [user?.id, user?.role]);

  const loadAttendees = () => {
    if (!selectedId) return;
    setListLoading(true);
    setListError(null);
    const listPromise = lookupQuery.trim()
      ? eventsApi.lookupRegistrations(selectedId, lookupQuery.trim())
      : eventsApi.attendees(selectedId);
    Promise.all([listPromise, eventsApi.attendance(selectedId)])
      .then(([attendeeResponse, attendanceResponse]) => {
        setAttendees(attendeeResponse.data || []);
        setAttendance(attendanceResponse.data);
      })
      .catch(setListError)
      .finally(() => setListLoading(false));
  };

  useEffect(() => {
    if (!selectedId) return undefined;
    loadAttendees();
    const refreshTimer = window.setInterval(loadAttendees, 5000);
    return () => window.clearInterval(refreshTimer);
  }, [selectedId, lookupQuery]);

  const submitToken = async (event) => {
    event.preventDefault();
    await checkInToken(token.trim());
  };

  const checkInToken = async (checkInToken) => {
    if (!checkInToken) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await eventsApi.checkIn(checkInToken, selectedId);
      setResult({ type: response.alreadyCheckedIn ? "duplicate" : "success", message: response.message, data: response.data });
      setToken("");
      loadAttendees();
    } catch (requestError) {
      setResult({ type: "error", message: requestError.message });
    } finally {
      setBusy(false);
    }
  };

  const checkInManual = async (registrationId) => {
    if (!selectedId || !registrationId) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await eventsApi.checkInByRegistration(selectedId, registrationId);
      setResult({ type: response.alreadyCheckedIn ? "duplicate" : "success", message: response.message, data: response.data });
      loadAttendees();
    } catch (requestError) {
      setResult({ type: "error", message: requestError.message });
    } finally {
      setBusy(false);
    }
  };

  if (!user) return <EmptyState title="A smooth welcome starts at the door." description="Sign in as a club admin or assigned check-in operator to check in attendees." action={<Link to="/auth" className="font-semibold underline">Sign in</Link>} />;

  return (
    <div className="mx-auto max-w-6xl">
      <SectionHeading eyebrow="At the door" title="Check-in desk" description="No scanner? No problem. A check-in token gets everyone through." action={<span className="inline-flex items-center gap-2 rounded-full bg-lime/40 px-4 py-2.5 text-xs font-bold"><ShieldCheck size={15} />One check-in per pass</span>} />
      {loading ? <LoadingState label="Getting your event desk ready..." /> : error ? <ErrorState error={error} onRetry={loadEvents} /> : !events.length && !isManager ? (
        <EmptyState title="The check-in desk is for event teams." description="Your ticket token is in My events. Club admins or assigned check-in operators can validate it when you arrive." action={<Link to="/my-events" className="inline-flex items-center gap-2 font-semibold underline">View my event pass <ArrowRight size={15} /></Link>} />
      ) : !events.length ? (
        <EmptyState title="Nothing to check in yet." description="Create and publish an event first. Your door team will be ready when your attendees are." action={<Link to="/manage" className="font-semibold underline">Open event studio</Link>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[.82fr_1.18fr]">
          <section className="rounded-[1.8rem] border border-line bg-white p-6 sm:p-8">
            <div className="mb-6 grid size-12 place-items-center rounded-2xl bg-lime/45"><QrCode size={23} /></div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Manual token entry</p>
            <h2 className="mt-2 font-display text-2xl font-semibold">Let’s get them in.</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Ask the attendee for the check-in token in their Univent event pass. Each pass can only be used once.</p>

            <QrCameraScanner onToken={checkInToken} disabled={busy} />

            <div className="my-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
              <span className="h-px flex-1 bg-line" />or enter a pass token<span className="h-px flex-1 bg-line" />
            </div>
            <label className="mt-7 block text-xs font-bold text-ink" htmlFor="check-in-token">Check-in token</label>
            <form onSubmit={submitToken} className="mt-2">
              <div className="flex gap-2 rounded-full border border-line bg-paper p-1.5 pl-4 focus-within:border-ink/40">
                <input id="check-in-token" required value={token} onChange={(event) => setToken(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70" placeholder="Paste or type token" autoComplete="off" />
                <Button type="submit" disabled={busy || !token.trim()} className="!px-4 !py-2.5">{busy ? "Checking..." : "Check in"}<ScanLine size={15} /></Button>
              </div>
            </form>

            {result && (
              <div className={`mt-4 rounded-2xl border p-4 ${result.type === "error" ? "border-rose-200 bg-rose-50 text-rose-900" : result.type === "duplicate" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`} role="status">
                <div className="flex items-center gap-2 font-semibold">
                  {result.type === "success" ? <CircleCheck size={18} /> : result.type === "duplicate" ? <Check size={18} /> : <UserRoundCheck size={18} />}
                  {result.type === "success" ? "They’re in!" : result.type === "duplicate" ? "Already checked in" : "Couldn’t check in"}
                </div>
                <p className="mt-1 text-sm leading-5">{result.message}</p>
                {result.data?.attendee?.name && (
                  <p className="mt-1.5 text-xs font-semibold">
                    {result.data.attendee.name}
                    {result.data.attendee.rollNumber ? ` · ${result.data.attendee.rollNumber}` : ""}
                  </p>
                )}
              </div>
            )}

            <div className="mt-7 rounded-2xl bg-paper p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Selected event</p>
              <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="form-input mt-2">
                {events.map((event) => <option key={event._id} value={event._id}>{event.title}</option>)}
              </select>
            </div>
          </section>

          <section className="rounded-[1.8rem] border border-line bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Live attendance</p>
                <h2 className="mt-2 font-display text-2xl font-semibold">{events.find((item) => String(item._id) === String(selectedId))?.title || "Your event"}</h2>
              </div>
              <Button variant="secondary" className="!px-4 !py-2.5" onClick={loadAttendees}><ScanLine size={15} />Refresh list</Button>
            </div>
            {listLoading ? <LoadingState label="Updating attendance..." /> : listError ? <ErrorState error={listError} onRetry={loadAttendees} /> : (
              <>
                <div className="mt-6 grid grid-cols-3 gap-2">
                  <CountCard label="Registered" value={attendance?.registered ?? 0} />
                  <CountCard label="Arrived" value={attendance?.checkedIn ?? 0} />
                  <CountCard label="Capacity" value={attendance?.capacity ?? 0} />
                </div>
                <div className="mt-5 flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2.5 focus-within:border-ink/40">
                  <Search size={16} className="text-muted" />
                  <input
                    type="search"
                    value={lookupQuery}
                    onChange={(event) => setLookupQuery(event.target.value)}
                    placeholder="Manual lookup by name, roll no, email, or registration ID"
                    aria-label="Manual registration lookup"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70"
                  />
                </div>
                <div className="mt-5 max-h-[360px] overflow-y-auto">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold">Expected guests</h3>
                    <span className="text-xs text-muted">{attendees.filter((attendee) => !attendee.checkedInAt).length} not arrived</span>
                  </div>
                  {attendees.length ? (
                    <div className="divide-y divide-line">
                      {attendees.map((attendee) => (
                        <div key={attendee._id || attendee.id} className="flex items-center gap-3 py-3">
                          <div className="avatar">{attendee.userId?.name?.slice(0, 1).toUpperCase() || "A"}</div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{attendee.userId?.name || "Attendee"}</p>
                            <p className="truncate text-xs text-muted">{attendee.userId?.rollNumber || attendee.userId?.email}</p>
                          </div>
                          {attendee.checkedInAt ? (
                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">Here</span>
                          ) : (
                            <Button
                              variant="secondary"
                              disabled={busy}
                              className="!px-3 !py-1.5 text-xs"
                              onClick={() => checkInManual(attendee._id || attendee.id)}
                            >
                              Check in
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : <p className="rounded-2xl bg-paper px-4 py-5 text-sm text-muted">{lookupQuery.trim() ? "No matching registrations found." : "Registrations will show up here."}</p>}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function CountCard({ label, value }) {
  return <div className="rounded-2xl bg-paper p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-muted">{label}</p><p className="mt-1.5 font-display text-2xl font-semibold">{value}</p></div>;
}
