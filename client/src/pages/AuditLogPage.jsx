import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { auditApi } from "../api/client.js";
import { EmptyState, ErrorState, LoadingState, SectionHeading } from "../components/ui.jsx";

const actionLabels = {
  "club.status_changed": "Club status changed",
  "event.attendees_exported": "Attendee CSV exported",
  "event.cancelled": "Event cancelled",
  "operator.assigned": "Check-in operator assigned",
  "operator.removed": "Check-in operator removed",
  "user.role_changed": "User role changed",
};

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], count: 0, limit: 50 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    auditApi.list(page)
      .then(setResult)
      .catch(setError)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page]);

  const pageCount = Math.max(1, Math.ceil(result.count / result.limit));

  return (
    <div className="mx-auto max-w-5xl">
      <SectionHeading
        eyebrow="Governance"
        title="Audit log"
        description="A record of selected sensitive changes and event attendee exports."
        action={<span className="grid size-11 place-items-center rounded-full bg-lime/50"><ShieldCheck size={20} /></span>}
      />
      {loading ? <LoadingState label="Loading audit records..." /> : error ? <ErrorState error={error} onRetry={load} /> : !result.data.length ? (
        <EmptyState title="No audit events yet." description="Role changes, club status changes, event cancellations, and attendee exports will appear here." />
      ) : (
        <>
          <div className="overflow-hidden rounded-3xl border border-line bg-white">
            <div className="divide-y divide-line">
              {result.data.map((entry) => (
                <article key={entry._id} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">{actionLabels[entry.action] || entry.action}</h2>
                    <p className="mt-1 text-xs text-muted">
                      {entry.targetType} · {String(entry.targetId)} · actor {String(entry.actorId)}
                    </p>
                    {Object.keys(entry.metadata || {}).length > 0 && (
                      <p className="mt-1 text-xs text-muted">
                        {Object.entries(entry.metadata).map(([key, value]) => `${key}: ${value ?? "—"}`).join(" · ")}
                      </p>
                    )}
                  </div>
                  <time className="text-xs text-muted" dateTime={entry.createdAt}>
                    {new Date(entry.createdAt).toLocaleString()}
                  </time>
                </article>
              ))}
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <button type="button" className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-semibold disabled:opacity-50" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
              <ArrowLeft size={14} />Previous
            </button>
            <span className="text-xs text-muted">Page {page} of {pageCount}</span>
            <button type="button" className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-semibold disabled:opacity-50" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount}>
              Next<ArrowRight size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
