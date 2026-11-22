import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Pagination from "../../components/Pagination";
import { adminService } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import type { AdminAttendance } from "../../types";

const time = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const statusBadge: Record<string, string> = {
  present: "bg-green-100 text-green-800",
  late: "bg-yellow-100 text-yellow-800",
  rejected: "bg-red-100 text-red-800",
  pending: "bg-slate-200 text-slate-700",
  absent: "bg-red-100 text-red-800",
};

const reviewColor: Record<string, string> = {
  pending: "text-slate-500",
  approved: "text-green-700",
  rejected: "text-red-600",
};

export default function Attendance() {
  const [date, setDate] = useState(localToday());
  const [review, setReview] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<AdminAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminService
      .attendance({ date: date || undefined, reviewStatus: review || undefined, page })
      .then((d) => {
        if (cancelled) return;
        setRows(d.items);
        setPages(d.pages);
        setTotal(d.total);
      })
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [date, review, page, reloadKey]);

  const decide = async (r: AdminAttendance, decision: "approved" | "rejected") => {
    let note: string | undefined;
    if (decision === "rejected") {
      const answer = window.prompt("Reason for rejecting (shown to the employee):");
      if (answer === null) return;
      note = answer.trim() || undefined;
    }
    try {
      await adminService.reviewAttendance(r._id, decision, note);
      toast.success(decision === "approved" ? "Approved" : "Rejected");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">Attendance</h1>
      <p className="text-sm text-slate-500">{total} record(s)</p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="field w-auto" />
        <select value={review} onChange={(e) => { setReview(e.target.value); setPage(1); }} className="field w-auto">
          <option value="">All reviews</option>
          <option value="pending">Not reviewed</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        {date && <button onClick={() => setDate("")} className="link-btn text-blue-600">Show all dates</button>}
      </div>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Employee</th>
              <th className="th">Date</th>
              <th className="th">In</th>
              <th className="th">Out</th>
              <th className="th">Distance</th>
              <th className="th">Status</th>
              <th className="th text-right">Review</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">No attendance records.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.userId?.fullName ?? "Deleted user"}</div>
                    <div className="font-mono text-xs text-slate-500">{r.userId?.employeeId}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{r.date}</td>
                  <td className="px-4 py-3">{time(r.checkInAt)}</td>
                  <td className="px-4 py-3">{time(r.checkOutAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{r.verification?.distanceMeters != null ? `${r.verification.distanceMeters} m` : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`pill ${statusBadge[r.status]}`}>{r.status}</span>
                    <div className={`mt-1 text-xs ${reviewColor[r.reviewStatus]}`}>
                      {r.reviewStatus === "pending" ? "not reviewed" : r.reviewStatus}
                      {r.reviewNote ? `: ${r.reviewNote}` : ""}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {r.reviewStatus !== "approved" && <button onClick={() => decide(r, "approved")} className="link-btn mr-3 text-green-700">Approve</button>}
                    {r.reviewStatus !== "rejected" && <button onClick={() => decide(r, "rejected")} className="link-btn text-red-600">Reject</button>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={pages} onPage={setPage} />

      <p className="mt-3 text-xs text-slate-500">
        Rejecting a record means that day is unpaid. Approving a rejected record restores it. Employees who did not check in have no record, so they do not appear here.
      </p>
    </div>
  );
}