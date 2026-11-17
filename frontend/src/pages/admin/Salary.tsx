import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { adminService } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import { currentMonth } from "../../utils/location";
import { money } from "../../utils/format";
import type { SalarySummaryRow } from "../../types";

export default function Salary() {
  const [month, setMonth] = useState(currentMonth());
  const [rows, setRows] = useState<SalarySummaryRow[]>([]);
  const [totals, setTotals] = useState({ earned: 0, deducted: 0, projected: 0 });
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [position, setPosition] = useState("");
  const [rate, setRate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminService
      .salarySummary(month)
      .then((d) => {
        if (cancelled) return;
        setRows(d.employees);
        setTotals(d.totals);
      })
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [month, reloadKey]);

  const saveRates = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setSaving(true);
      try {
        const msg = await adminService.setRates(position.trim(), Number(rate));
        toast.success(msg);
        setRate("");
        setReloadKey((k) => k + 1);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setSaving(false);
      }
    },
    [position, rate]
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Salary</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="rounded-lg border border-gray-300 p-2 text-sm"
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Total earned so far</div>
          <div className="text-2xl font-bold text-green-700">{money(totals.earned)}</div>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Total deducted so far</div>
          <div className="text-2xl font-bold text-red-600">{money(totals.deducted)}</div>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="text-xs text-gray-500">Expected by month end</div>
          <div className="text-2xl font-bold">{money(totals.projected)}</div>
        </div>
      </div>

      <form onSubmit={saveRates} className="mt-4 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium">Position</label>
          <input
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            required
            placeholder="Operator"
            className="rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Daily rate</label>
          <input
            type="number"
            min={0}
            step="any"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            required
            placeholder="1500"
            className="rounded-lg border border-gray-300 p-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Set rate for everyone with this position"}
        </button>
      </form>
      <p className="mt-1 text-xs text-gray-500">
        Changing a rate recalculates the whole month, including days already passed.
      </p>

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Rate</th>
              <th className="px-4 py-3 text-right">Earned</th>
              <th className="px-4 py-3 text-right">Deducted</th>
              <th className="px-4 py-3 text-right">Expected</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-500">No active employees yet.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.employee._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.employee.fullName}</div>
                    <div className="text-xs text-gray-500">
                      {r.employee.employeeId} {r.employee.position ? `· ${r.employee.position}` : ""}
                    </div>
                    {r.issue && <div className="text-xs text-red-600">{r.issue}</div>}
                  </td>
                  <td className="px-4 py-3">{r.employee.dailyRate ? money(r.employee.dailyRate) : "—"}</td>
                  <td className="px-4 py-3 text-right text-green-700">{r.salary ? money(r.salary.earned) : "—"}</td>
                  <td className="px-4 py-3 text-right text-red-600">{r.salary ? money(r.salary.deducted) : "—"}</td>
                  <td className="px-4 py-3 text-right">{r.salary ? money(r.salary.projected) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link to={`/admin/employees/${r.employee._id}`} className="text-blue-600 hover:underline">
                      View days
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}