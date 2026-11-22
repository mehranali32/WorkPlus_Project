import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Pagination from "../../components/Pagination";
import { adminService } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import type { AdminLeave } from "../../types";
import LeaveReviewModal from "../../components/LeaveReviewModal";

const badge: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-slate-200 text-slate-700",
};

export default function LeaveRequests() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [items, setItems] = useState<AdminLeave[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [reviewing, setReviewing] = useState<AdminLeave | null>(null);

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

  // const decide = async (l: AdminLeave, decision: "approved" | "rejected") => {
  //   const answer = window.prompt(
  //     decision === "approved" ? "Note for the employee (optional):" : "Reason for rejecting (shown to the employee):"
  //   );
  //   if (answer === null) return;
  //   try {
  //     await adminService.reviewLeave(l._id, decision, answer.trim() || undefined);
  //     toast.success(decision === "approved" ? "Leave approved" : "Leave rejected");
  //     setReloadKey((k) => k + 1);
  //   } catch (err) {
  //     toast.error(getErrorMessage(err));
  //   }
  // };
    const reject = async (l: AdminLeave) => {
    const answer = window.prompt("Reason for rejecting (shown to the employee):");
    if (answer === null) return;
    try {
      await adminService.reviewLeave(l._id, "rejected", answer.trim() || undefined);
      toast.success("Leave rejected");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Leave requests</h1>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="field w-auto">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
          <option value="">All</option>
        </select>
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          <p className="text-slate-500">Loading...</p>
        ) : items.length === 0 ? (
          <p className="card p-8 text-center text-slate-500">No requests here.</p>
        ) : (
          items.map((l) => (
            <div key={l._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">
                    {l.userId?.fullName ?? "Deleted user"}{" "}
                    <span className="font-mono text-xs font-normal text-slate-500">{l.userId?.employeeId}</span>
                  </div>
                  <div className="text-xs text-slate-500">{[l.userId?.position, l.userId?.department].filter(Boolean).join(" · ")}</div>
                </div>
                <span className={`pill ${badge[l.status]}`}>{l.status}
                  
                </span>
                {l.status === "approved" && <span className="pill bg-blue-100 text-blue-700">{l.paid ? "Paid" : "Unpaid"}</span>}
                
              </div>

              <div className="mt-3 text-sm">
                <span className="font-medium capitalize">{l.type}</span> · {l.startDate} to {l.endDate} ({l.days} day{l.days > 1 ? "s" : ""})
              </div>
              <p className="mt-1 text-sm text-slate-600">{l.reason}</p>
              {l.reviewNote && <p className="mt-1 text-xs text-slate-500">Your note: {l.reviewNote}</p>}

              {l.status === "pending" && (
                <div className="mt-4 flex gap-3">
                  <button
                  //  onClick={() => decide(l, "approved")}
                  onClick={() => setReviewing(l)}
                    className="btn-success">Approve</button>

                  <button 
                  // onClick={() => decide(l, "rejected")}
                  onClick={() => reject(l)}
                   className="btn-danger">Reject</button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
{reviewing && <LeaveReviewModal leave={reviewing} onClose={() => setReviewing(null)} onDone={() => setReloadKey((k) => k + 1)} />}
      <Pagination page={page} pages={pages} onPage={setPage} />

      <p className="mt-4 text-xs text-slate-500">
        Approved leave days are unpaid by default, and the employee cannot check in on those dates. To pay a day anyway, use "Adjust pay" on the employee's page.
      </p>
    </div>
    
  );
}