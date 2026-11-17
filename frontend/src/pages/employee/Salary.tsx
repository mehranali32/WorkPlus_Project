import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { salaryService } from "../../services/salaryService";
import { getErrorMessage } from "../../services/api";
import { currentMonth } from "../../utils/location";
import type { Salary as SalaryData } from "../../types";

const label: Record<string, string> = {
  full_day: "Full day",
  half_day: "Half day",
  absent: "Absent",
  leave_unpaid: "Leave (unpaid)",
  rejected: "Rejected",
  admin_adjusted: "Adjusted by admin",
  in_progress: "In progress",
  pending: "Today",
  upcoming: "Upcoming",
};

const color = (f: number | null) =>
  f === null ? "text-gray-500" : f === 1 ? "text-green-700" : f === 0 ? "text-red-600" : "text-yellow-700";

const money = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function Salary() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<SalaryData | null>(null);
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    salaryService
      .mine(month)
      .then((s) => {
        if (cancelled) return;
        setData(s);
        setProblem("");
      })
      .catch((err) => {
        if (cancelled) return;
        setData(null);
        setProblem(getErrorMessage(err));
        toast.error(getErrorMessage(err));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [month]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My salary</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="rounded-lg border border-gray-300 p-2 text-sm" />
      </div>

      {loading ? (
        <p className="mt-6 text-gray-500">Loading...</p>
      ) : !data ? (
        <p className="mt-6 rounded-xl bg-yellow-50 p-6 text-sm text-yellow-800">{problem}</p>
      ) : (
        <>
          {data.dailyRate === 0 && (
            <p className="mt-4 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
              Your daily rate is not set yet. Ask your admin.
            </p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <div className="text-xs text-gray-500">Earned so far</div>
              <div className="text-2xl font-bold text-green-700">{money(data.earned)}</div>
            </div>
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <div className="text-xs text-gray-500">Deducted so far</div>
              <div className="text-2xl font-bold text-red-600">{money(data.deducted)}</div>
            </div>
            <div className="rounded-xl bg-white p-4 shadow-sm">
              <div className="text-xs text-gray-500">Expected by month end</div>
              <div className="text-2xl font-bold">{money(data.projected)}</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Daily rate {money(data.dailyRate)} · {data.workingDaysInMonth} working days. "Expected" assumes you lose no more days.
          </p>

          <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.days.map((d) => (
                  <tr key={d.date}>
                    <td className="whitespace-nowrap px-4 py-2.5">{d.date}</td>
                    <td className="px-4 py-2.5">
                      <span className={color(d.fraction)}>{label[d.status] ?? d.status}</span>
                      {d.note && <div className="text-xs text-gray-500">{d.note}</div>}
                    </td>
                    <td className="px-4 py-2.5 text-right">{d.amount === null ? "—" : money(d.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}