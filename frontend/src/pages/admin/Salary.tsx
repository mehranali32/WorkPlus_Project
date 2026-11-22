import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import StatCard from "../../components/StatCard";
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

  const saveRates = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      toast.success(await adminService.setRates(position.trim(), Number(rate)));
      setRate("");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Salary</h1>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field w-auto" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Total earned so far" value={money(totals.earned)} color="text-green-700" />
        <StatCard label="Total deducted so far" value={money(totals.deducted)} color="text-red-600" />
        <StatCard label="Expected by month end" value={money(totals.projected)} />
      </div>

      <form onSubmit={saveRates} className="card mt-4 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="label">Position</label>
          <input value={position} onChange={(e) => setPosition(e.target.value)} required placeholder="Operator" className="field" />
        </div>
        <div>
          <label className="label">Daily rate</label>
          <input type="number" min={0} step="any" value={rate} onChange={(e) => setRate(e.target.value)} required placeholder="1500" className="field" />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving..." : "Set rate for everyone with this position"}
        </button>
      </form>
      <p className="mt-1 text-xs text-slate-500">Changing a rate recalculates the whole month, including days already passed.</p>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Employee</th>
              <th className="th">Rate</th>
              <th className="th text-right">Earned</th>
              <th className="th text-right">Deducted</th>
              <th className="th text-right">Expected</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No active employees yet.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.employee._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.employee.fullName}</div>
                    <div className="text-xs text-slate-500">{r.employee.employeeId} {r.employee.position ? `· ${r.employee.position}` : ""}</div>
                    {r.issue && <div className="text-xs text-red-600">{r.issue}</div>}
                  </td>
                  <td className="px-4 py-3">{r.employee.dailyRate ? money(r.employee.dailyRate) : "—"}</td>
                  <td className="px-4 py-3 text-right text-green-700">{r.salary ? money(r.salary.earned) : "—"}</td>
                  <td className="px-4 py-3 text-right text-red-600">{r.salary ? money(r.salary.deducted) : "—"}</td>
                  <td className="px-4 py-3 text-right">{r.salary ? money(r.salary.projected) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link to={`/admin/employees/${r.employee._id}`} className="link-btn text-blue-600">View days</Link>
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