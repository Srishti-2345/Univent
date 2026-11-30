import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { operatorsApi } from "../api/client.js";
import { Button, Notice } from "./ui.jsx";

export default function EventOperatorsPanel({ eventId, attendees = [] }) {
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [email, setEmail] = useState("");

  const load = () => {
    if (!eventId) {
      setOperators([]);
      return;
    }
    setLoading(true);
    setError("");
    operatorsApi
      .listForEvent(eventId)
      .then((res) => setOperators(res.data || []))
      .catch((err) => setError(err.message || "Could not load operators"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setNotice(null);
    setFormOpen(false);
    load();
  }, [eventId]);

  const assignedIds = new Set(
    operators.map((op) => String(op.userId?._id || op.userId))
  );
  const availableAttendees = attendees.filter(
    (a) => a.userId?._id && !assignedIds.has(String(a.userId._id))
  );

  const handleAssign = async (e) => {
    e.preventDefault();
    setNotice(null);

    const payload = selectedUserId
      ? { userId: selectedUserId }
      : email.trim()
      ? { email: email.trim() }
      : null;

    if (!payload) {
      setNotice({
        type: "error",
        text: "Select an attendee or enter a user email.",
      });
      return;
    }

    setBusy(true);
    try {
      const res = await operatorsApi.assign(eventId, payload);
      setNotice({
        type: "success",
        text: res.message || "Check-in operator assigned.",
      });
      setSelectedUserId("");
      setEmail("");
      setFormOpen(false);
      load();
    } catch (err) {
      setNotice({
        type: "error",
        text: err.message || "Could not assign operator.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (userId) => {
    setNotice(null);
    setRemovingId(userId);
    try {
      await operatorsApi.remove(eventId, userId);
      setOperators((prev) =>
        prev.filter((op) => String(op.userId?._id || op.userId) !== String(userId))
      );
      setNotice({ type: "success", text: "Check-in operator removed." });
    } catch (err) {
      setNotice({
        type: "error",
        text: err.message || "Could not remove operator.",
      });
    } finally {
      setRemovingId("");
    }
  };

  return (
    <div className="mt-8 border-t border-line pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">
            Check-in operators
          </h3>
          <p className="mt-1 text-xs text-muted">
            Assigned operators can scan QR passes and check in attendees for this event only.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-muted">
            {operators.length} assigned
          </span>
          <Button
            variant="secondary"
            className="!px-3.5 !py-2 text-xs"
            onClick={() => setFormOpen((open) => !open)}
          >
            <Plus size={14} />
            {formOpen ? "Close" : "Add operator"}
          </Button>
        </div>
      </div>

      {notice && (
        <Notice
          variant={notice.type === "success" ? "success" : "error"}
          className="mt-3"
        >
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
                <option value="">— Or enter user email below —</option>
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
              User email
              <input
                type="email"
                className="form-input"
                placeholder="operator@univent.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required={!selectedUserId}
              />
            </label>
          )}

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
              <ShieldCheck size={14} />
              {busy ? "Assigning..." : "Assign operator"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-3 text-xs text-muted">Loading operators...</p>
      ) : error ? (
        <p className="mt-3 text-xs text-rose-700">{error}</p>
      ) : operators.length ? (
        <div className="mt-3 divide-y divide-line">
          {operators.map((op) => {
            const opUserId = op.userId?._id || op.userId;
            return (
              <div
                key={op._id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {op.userId?.name || "User"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {op.userId?.email}
                    {op.userId?.rollNumber ? ` · ${op.userId.rollNumber}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={removingId === opUserId}
                  onClick={() => handleRemove(opUserId)}
                  className="inline-flex size-8 items-center justify-center rounded-full border border-rose-200 text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  title="Remove operator"
                  aria-label={`Remove ${op.userId?.name || "operator"}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">
          No check-in operators assigned to this event yet.
        </p>
      )}
    </div>
  );
}
