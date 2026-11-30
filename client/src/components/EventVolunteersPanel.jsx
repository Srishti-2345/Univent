import { Plus, Trash2, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { volunteersApi } from "../api/client.js";
import { Button, Notice } from "./ui.jsx";

const STATUS_OPTIONS = ["assigned", "confirmed", "completed", "cancelled"];

const statusBadgeClass = (status) => {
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

export default function EventVolunteersPanel({ eventId, attendees = [] }) {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [email, setEmail] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");

  const load = () => {
    if (!eventId) {
      setVolunteers([]);
      return;
    }
    setLoading(true);
    setError("");
    volunteersApi
      .listForEvent(eventId)
      .then((res) => setVolunteers(res.data || []))
      .catch((err) => setError(err.message || "Could not load volunteers"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setNotice(null);
    setFormOpen(false);
    load();
  }, [eventId]);

  const assignedUserIds = new Set(
    volunteers.map((v) => String(v.userId?._id || v.userId))
  );
  const availableAttendees = attendees.filter(
    (a) => a.userId?._id && !assignedUserIds.has(String(a.userId._id))
  );

  const handleAssign = async (e) => {
    e.preventDefault();
    setNotice(null);

    const payload = {
      roleTitle: roleTitle.trim(),
      taskDescription: taskDescription.trim(),
    };
    if (selectedUserId) {
      payload.userId = selectedUserId;
    } else if (email.trim()) {
      payload.email = email.trim();
    } else {
      setNotice({ type: "error", text: "Select an attendee or enter a student email." });
      return;
    }

    setBusy(true);
    try {
      const res = await volunteersApi.assign(eventId, payload);
      setNotice({ type: "success", text: res.message || "Volunteer assigned." });
      setSelectedUserId("");
      setEmail("");
      setRoleTitle("");
      setTaskDescription("");
      setFormOpen(false);
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not assign volunteer." });
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (volunteerId, status) => {
    setNotice(null);
    setUpdatingId(volunteerId);
    try {
      const res = await volunteersApi.update(volunteerId, { status });
      setVolunteers((prev) =>
        prev.map((v) => (v._id === volunteerId ? res.data : v))
      );
      setNotice({ type: "success", text: "Volunteer status updated." });
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not update status." });
    } finally {
      setUpdatingId("");
    }
  };

  const handleRemove = async (volunteerId) => {
    setNotice(null);
    setUpdatingId(volunteerId);
    try {
      await volunteersApi.remove(volunteerId);
      setVolunteers((prev) => prev.filter((v) => v._id !== volunteerId));
      setNotice({ type: "success", text: "Volunteer removed." });
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not remove volunteer." });
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="mt-8 border-t border-line pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">Event volunteers</h3>
          <p className="mt-1 text-xs text-muted">
            Assign students to roles and track confirmation for this event.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-muted">
            {volunteers.length} assigned
          </span>
          <Button
            variant="secondary"
            className="!px-3.5 !py-2 text-xs"
            onClick={() => setFormOpen((open) => !open)}
          >
            <Plus size={14} />
            {formOpen ? "Close" : "Assign volunteer"}
          </Button>
        </div>
      </div>

      {notice && (
        <Notice variant={notice.type === "success" ? "success" : "error"} className="mt-3">
          {notice.text}
        </Notice>
      )}

      {formOpen && (
        <form
          onSubmit={handleAssign}
          className="mt-4 space-y-3 rounded-2xl border border-line bg-paper/70 p-4"
        >
          {availableAttendees.length > 0 && (
            <label className="block space-y-1.5 text-xs font-semibold text-ink">
              Pick from registered attendees
              <select
                className="form-input"
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  if (e.target.value) setEmail("");
                }}
              >
                <option value="">— Or enter student email below —</option>
                {availableAttendees.map((a) => (
                  <option key={a.userId._id} value={a.userId._id}>
                    {a.userId.name} ({a.userId.rollNumber || a.userId.email})
                  </option>
                ))}
              </select>
            </label>
          )}

          {!selectedUserId && (
            <label className="block space-y-1.5 text-xs font-semibold text-ink">
              Student email
              <input
                type="email"
                className="form-input"
                placeholder="student@univent.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required={!selectedUserId}
              />
            </label>
          )}

          <label className="block space-y-1.5 text-xs font-semibold text-ink">
            Role title
            <input
              type="text"
              className="form-input"
              maxLength={100}
              placeholder="e.g. Registration & Badge Desk"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              required
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-ink">
            Task description (optional)
            <textarea
              rows={2}
              className="form-input resize-y"
              placeholder="Brief duties for this role"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
            />
          </label>

          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              className="!px-3.5 !py-2 text-xs"
              onClick={() => setFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" className="!px-4 !py-2 text-xs" disabled={busy}>
              <UserCheck size={14} />
              {busy ? "Assigning..." : "Assign"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-3 text-xs text-muted">Loading volunteers...</p>
      ) : error ? (
        <p className="mt-3 text-xs text-rose-700">{error}</p>
      ) : volunteers.length ? (
        <div className="mt-3 divide-y divide-line">
          {volunteers.map((vol) => (
            <div
              key={vol._id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink">
                    {vol.userId?.name || "Student"}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusBadgeClass(vol.status)}`}
                  >
                    {vol.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-ink/80">
                  {vol.roleTitle}
                  {vol.userId?.rollNumber ? ` · ${vol.userId.rollNumber}` : ""}
                  {vol.userId?.email ? ` · ${vol.userId.email}` : ""}
                </p>
                {vol.taskDescription && (
                  <p className="mt-1 text-xs text-muted">{vol.taskDescription}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`Status for ${vol.userId?.name || "volunteer"}`}
                  value={vol.status}
                  disabled={updatingId === vol._id}
                  onChange={(e) => handleStatusChange(vol._id, e.target.value)}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink outline-none focus:border-ink/40"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={updatingId === vol._id}
                  onClick={() => handleRemove(vol._id)}
                  className="inline-flex size-8 items-center justify-center rounded-full border border-rose-200 text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  title="Remove volunteer"
                  aria-label={`Remove ${vol.userId?.name || "volunteer"}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">
          No volunteers assigned to this event yet.
        </p>
      )}
    </div>
  );
}
