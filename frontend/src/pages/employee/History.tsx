import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { attendanceService } from "../../services/attendanceService";
import { getErrorMessage } from "../../services/api";
import { currentMonth } from "../../utils/location";
import type { AttendanceRecord } from "../../types";

const time = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

const badge: Record<string, string> = {
  present: "bg-green-100 text-green-800",
  late: "bg-yellow-100 text-yellow-800",
  rejected: "bg-red-100 text-red-800",
  pending: "bg-gray-200 text-gray-700",
  absent: "bg-red-100 text-red-800",
};

export default function History() {
  const [month, setMonth] = useState(currentMonth());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    attendanceService
      .history(month)
      .then((d) => {
        if (cancelled) return;
        setRecords(d.records);
        setSummary(d.summary);
      })
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [month]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Attendance history</h1>
        <input
          type="month"
          value={month}
          max={currentMonth()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="rounded-lg border border-gray-300 p-2 text-sm"
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        {(["present", "late", "rejected"] as const).map((s) => (
          <div key={s} className="rounded-xl bg-white p-3 shadow-sm">
            <div className="text-2xl font-bold">{summary[s] ?? 0}</div>
            <div className="text-xs capitalize text-gray-500">{s}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">In</th>
              <th className="px-4 py-3">Out</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No records this month.</td></tr>
            ) : (
              records.map((r) => (
                <tr key={r._id}>
                  <td className="whitespace-nowrap px-4 py-3">{r.date}</td>
                  <td className="px-4 py-3">{time(r.checkInAt)}</td>
                  <td className="px-4 py-3">{time(r.checkOutAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[r.status]}`}>{r.status}</span>
                    {r.reviewNote && <div className="mt-1 text-xs text-gray-500">{r.reviewNote}</div>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        Days with no record are absences, unless you had approved leave. Your Salary page shows how each day is paid.
      </p>
    </div>
  );
}