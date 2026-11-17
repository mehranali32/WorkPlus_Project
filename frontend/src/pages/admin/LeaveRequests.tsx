import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminService } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import type { AdminLeave } from "../../types";

const badge: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-200 text-gray-700",
};

export default function LeaveRequests() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [items, setItems] = useState<AdminLeave[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminService
      .leaves({ status: status || undefined, page })
      .then((d) => {
        if (cancelled) return;
        setItems(d.items);
        setPages(d.pages);
      })
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status, page, reloadKey]);

  const decide = async (l: AdminLeave, decision: "approved" | "rejected") => {
    const answer = window.prompt(
      decision === "approved" ? "Note for the employee (optional):" : "Reason for rejecting (shown to the employee):"
    );
    if (answer === null) return; // cancelled
    try {
      await adminService.reviewLeave(l._id, decision, answer.trim() || undefined);
      toast.success(decision === "approved" ? "Leave approved" : "Leave rejected");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Leave requests</h1>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-300 p-2.5 text-sm"
        >
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
          <option value="">All</option>
        </select>
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : items.length === 0 ? (
          <p className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">No requests here.</p>
        ) : (
          items.map((l) => (
            <div key={l._id} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">
                    {l.userId?.fullName ?? "Deleted user"}{" "}
                    <span className="font-mono text-xs font-normal text-gray-500">{l.userId?.employeeId}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {[l.userId?.position, l.userId?.department].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[l.status]}`}>{l.status}</span>
              </div>

              <div className="mt-3 text-sm">
                <span className="font-medium capitalize">{l.type}</span> · {l.startDate} to {l.endDate} ({l.days} day
                {l.days > 1 ? "s" : ""})
              </div>
              <p className="mt-1 text-sm text-gray-600">{l.reason}</p>
              {l.reviewNote && <p className="mt-1 text-xs text-gray-500">Your note: {l.reviewNote}</p>}

              {l.status === "pending" && (
                <div className="mt-4 flex gap-3">
                  <button onClick={() => decide(l, "approved")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
                    Approve
                  </button>
                  <button onClick={() => decide(l, "rejected")} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50">
            Previous
          </button>
          <span className="text-gray-600">Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50">
            Next
          </button>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        Approved leave days are unpaid by default, and the employee cannot check in on those dates. To pay a day anyway, use the Salary page (coming next).
      </p>
    </div>
  );
}