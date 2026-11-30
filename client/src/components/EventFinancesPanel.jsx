import { Plus, Trash2, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { financesApi } from "../api/client.js";
import { Button, Notice } from "./ui.jsx";

const SPONSOR_CATEGORIES = [
  { value: "sponsorship_title", label: "Title sponsorship" },
  { value: "sponsorship_gold", label: "Gold sponsorship" },
  { value: "sponsorship_silver", label: "Silver sponsorship" },
  { value: "sponsorship_inkind", label: "In-kind sponsorship" },
  { value: "other", label: "Other" },
];

const EXPENSE_CATEGORIES = [
  { value: "venue", label: "Venue" },
  { value: "food_refreshment", label: "Food & refreshments" },
  { value: "printing_marketing", label: "Printing & marketing" },
  { value: "prizes_swag", label: "Prizes & swag" },
  { value: "technical_equipment", label: "Technical equipment" },
  { value: "travel_logistics", label: "Travel & logistics" },
  { value: "other", label: "Other" },
];

const STATUS_OPTIONS = ["planned", "received", "paid", "cancelled"];

const categoryLabel = (value) => {
  const all = [...SPONSOR_CATEGORIES, ...EXPENSE_CATEGORIES];
  return all.find((item) => item.value === value)?.label || value;
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const initialEntry = () => ({
  type: "sponsor",
  title: "",
  category: "sponsorship_title",
  amount: "",
  status: "planned",
  notes: "",
});

export default function EventFinancesPanel({ eventId }) {
  const [summary, setSummary] = useState({
    totalSponsors: 0,
    totalExpenses: 0,
    netBalance: 0,
  });
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [form, setForm] = useState(initialEntry);

  const load = () => {
    if (!eventId) {
      setEntries([]);
      setSummary({ totalSponsors: 0, totalExpenses: 0, netBalance: 0 });
      return;
    }
    setLoading(true);
    setError("");
    financesApi
      .listForEvent(eventId)
      .then((res) => {
        setSummary(
          res.data?.summary || {
            totalSponsors: 0,
            totalExpenses: 0,
            netBalance: 0,
          }
        );
        setEntries(res.data?.entries || []);
      })
      .catch((err) => setError(err.message || "Could not load finances"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setNotice(null);
    setFormOpen(false);
    setForm(initialEntry());
    load();
  }, [eventId]);

  const categories =
    form.type === "sponsor" ? SPONSOR_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType) => {
    const defaultCategory =
      nextType === "sponsor" ? "sponsorship_title" : "venue";
    const defaultStatus = nextType === "sponsor" ? "received" : "planned";
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: defaultCategory,
      status: defaultStatus,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setNotice(null);
    const numericAmount = Number(form.amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      setNotice({ type: "error", text: "Amount must be a non-negative number." });
      return;
    }

    setBusy(true);
    try {
      const res = await financesApi.create(eventId, {
        type: form.type,
        title: form.title.trim(),
        category: form.category,
        amount: numericAmount,
        status: form.status,
        notes: form.notes.trim(),
      });
      setNotice({ type: "success", text: res.message || "Finance entry added." });
      setForm(initialEntry());
      setFormOpen(false);
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not save entry." });
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (entryId, status) => {
    setNotice(null);
    setUpdatingId(entryId);
    try {
      await financesApi.update(entryId, { status });
      setNotice({ type: "success", text: "Entry status updated." });
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not update entry." });
    } finally {
      setUpdatingId("");
    }
  };

  const handleDelete = async (entryId) => {
    setNotice(null);
    setUpdatingId(entryId);
    try {
      await financesApi.remove(entryId);
      setNotice({ type: "success", text: "Finance entry deleted." });
      load();
    } catch (err) {
      setNotice({ type: "error", text: err.message || "Could not delete entry." });
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="mt-8 border-t border-line pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">
            Sponsors &amp; budget
          </h3>
          <p className="mt-1 text-xs text-muted">
            Event-scoped sponsorship and expense tracking (cancelled entries are
            excluded from totals).
          </p>
        </div>
        <Button
          variant="secondary"
          className="!px-3.5 !py-2 text-xs"
          onClick={() => setFormOpen((open) => !open)}
        >
          <Plus size={14} />
          {formOpen ? "Close" : "Add entry"}
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-paper p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Sponsors
          </p>
          <p className="mt-2 font-display text-lg font-semibold text-emerald-700">
            {formatCurrency(summary.totalSponsors)}
          </p>
        </div>
        <div className="rounded-2xl bg-paper p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Expenses
          </p>
          <p className="mt-2 font-display text-lg font-semibold text-ink">
            {formatCurrency(summary.totalExpenses)}
          </p>
        </div>
        <div className="rounded-2xl bg-paper p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
            Net balance
          </p>
          <p
            className={`mt-2 font-display text-lg font-semibold ${
              summary.netBalance < 0 ? "text-rose-700" : "text-ink"
            }`}
          >
            {formatCurrency(summary.netBalance)}
          </p>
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
          onSubmit={handleCreate}
          className="mt-4 space-y-3 rounded-2xl border border-line bg-paper/70 p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-ink">
              Entry type
              <select
                className="form-input"
                value={form.type}
                onChange={(e) => handleTypeChange(e.target.value)}
              >
                <option value="sponsor">Sponsor</option>
                <option value="expense">Expense</option>
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-ink">
              Category
              <select
                className="form-input"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                {categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-ink">
            Title
            <input
              type="text"
              className="form-input"
              maxLength={150}
              placeholder={
                form.type === "sponsor"
                  ? "e.g. TechCorp Title Sponsorship"
                  : "e.g. Lunch & Refreshments"
              }
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              required
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-xs font-semibold text-ink">
              Amount (₹)
              <input
                type="number"
                min="0"
                step="any"
                className="form-input"
                placeholder="0"
                value={form.amount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, amount: e.target.value }))
                }
                required
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-ink">
              Status
              <select
                className="form-input"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value }))
                }
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-ink">
            Notes (optional)
            <textarea
              rows={2}
              className="form-input resize-y"
              placeholder="Any details or deliverables"
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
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
              <Wallet size={14} />
              {busy ? "Saving..." : "Save entry"}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-3 text-xs text-muted">Loading budget entries...</p>
      ) : error ? (
        <p className="mt-3 text-xs text-rose-700">{error}</p>
      ) : entries.length ? (
        <div className="mt-3 divide-y divide-line">
          {entries.map((entry) => (
            <div
              key={entry._id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      entry.type === "sponsor"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {entry.type}
                  </span>
                  <p className="truncate text-sm font-semibold text-ink">
                    {entry.title}
                  </p>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {categoryLabel(entry.category)} ·{" "}
                  <span className="font-semibold text-ink">
                    {formatCurrency(entry.amount)}
                  </span>
                  {entry.status === "cancelled" ? " (excluded)" : ""}
                </p>
                {entry.notes && (
                  <p className="mt-1 text-xs text-muted">{entry.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`Status for ${entry.title}`}
                  value={entry.status}
                  disabled={updatingId === entry._id}
                  onChange={(e) => handleStatusChange(entry._id, e.target.value)}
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
                  disabled={updatingId === entry._id}
                  onClick={() => handleDelete(entry._id)}
                  className="inline-flex size-8 items-center justify-center rounded-full border border-rose-200 text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  title="Delete entry"
                  aria-label={`Delete ${entry.title}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-paper px-4 py-5 text-sm text-muted">
          No sponsors or expenses logged for this event yet.
        </p>
      )}
    </div>
  );
}
