import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import StatCard from "../../components/StatCard";
import { payrollService } from "../../services/payrollService";
import { getErrorMessage } from "../../services/api";
import { downloadCsv } from "../../utils/csv";
import { money } from "../../utils/format";
import type { PayrollRecord } from "../../types";




// Default: last month (a month can only be closed after it ends)
const lastMonth = () => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export default function Payroll() {
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.get("month") ?? "") ? (params.get("month") as string) : lastMonth();
  const setMonth = (m: string) => setParams({ month: m }, { replace: true });
  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [totals, setTotals] = useState({ earned: 0, bonus: 0, deduction: 0, netPay: 0 });
  const [skipped, setSkipped] = useState<{ name: string; reason: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [edit, setEdit] = useState<PayrollRecord | null>(null);
  const [form, setForm] = useState({ bonus: "0", deduction: "0", note: "" });

  const load = useCallback(() => {
    setLoading(true);
    payrollService
      .list(month)
      .then((d) => {
        setRecords(d.records);
        setTotals(d.totals);
      })
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [month]);

  useEffect(() => {
    setSkipped([]);
    load();
  }, [load]);

  const close = async () => {
    if (!window.confirm(`Close ${month}? Salaries for this month will be frozen into payslips.`)) return;
    setClosing(true);
    try {
      const r = await payrollService.close(month);
      toast.success(r.message);
      setSkipped(r.skipped);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setClosing(false);
    }
  };

  const run = async (fn: () => Promise<void>, ok: string) => {
    try {
      await fn();
      toast.success(ok);
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const exportCsv = () =>
    downloadCsv(`payroll-${month}.csv`, [
      ["Employee ID", "Name", "Position", "Earned", "Bonus", "Deduction", "Net pay", "Status"],
      ...records.map((r) => [r.employeeCode ?? "", r.employeeName, r.position ?? "", r.earned, r.bonus, r.deduction, r.netPay, r.status]),
    ]);

  const openEdit = (r: PayrollRecord) => {
    setEdit(r);
    setForm({ bonus: String(r.bonus), deduction: String(r.deduction), note: r.adjustNote ?? "" });
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    await run(
      () =>
        payrollService.adjust(edit._id, {
          bonus: Number(form.bonus) || 0,
          deduction: Number(form.deduction) || 0,
          ...(form.note.trim() ? { note: form.note.trim() } : {}),
        }),
      "Payslip updated"
    );
    setEdit(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Payroll</h1>
        <div className="flex flex-wrap gap-3">
                   <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field w-auto" />
          <button onClick={() => setMonth(lastMonth())} className="btn-secondary">Last month</button>
          <button onClick={() => setMonth(thisMonth())} className="btn-secondary">This month</button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Earned" value={money(totals.earned)} />
        <StatCard label="Bonus" value={money(totals.bonus)} color="text-green-700" />
        <StatCard label="Deductions" value={money(totals.deduction)} color="text-red-600" />
        <StatCard label="Net to pay" value={money(totals.netPay)} color="text-blue-700" />
      </div>

      {skipped.length > 0 && (
        <div className="mt-4 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
          <b>Skipped:</b>
          <ul className="mt-1 list-disc pl-5">
            {skipped.map((s) => <li key={s.name}>{s.name}: {s.reason}</li>)}
          </ul>
        </div>
      )}

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Employee</th>
              <th className="th text-right">Earned</th>
              <th className="th text-right">Bonus</th>
              <th className="th text-right">Deduction</th>
              <th className="th text-right">Net</th>
              <th className="th">Status</th>
              <th className="th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Nothing closed for {month}. Click "Close month".</td></tr>
            ) : (
              records.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.employeeName}</div>
                    <div className="text-xs text-slate-500">{r.employeeCode}</div>
                  </td>
                  <td className="px-4 py-3 text-right">{money(r.earned)}</td>
                  <td className="px-4 py-3 text-right">{money(r.bonus)}</td>
                  <td className="px-4 py-3 text-right">{money(r.deduction)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{money(r.netPay)}</td>
                  <td className="px-4 py-3">
                    <span className={`pill ${r.status === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>{r.status}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link to={`/admin/payslip/${r._id}`} className="link-btn mr-3 text-blue-600">Payslip</Link>
                    {r.status === "closed" && (
                      <>
                        <button onClick={() => openEdit(r)} className="link-btn mr-3 text-blue-600">Adjust</button>
                        <button onClick={() => window.confirm("Mark as paid? This locks the payslip.") && run(() => payrollService.pay(r._id), "Marked as paid")} className="link-btn mr-3 text-green-700">Mark paid</button>
                        <button onClick={() => window.confirm("Reopen? The payslip is deleted so you can recalculate.") && run(() => payrollService.reopen(r._id), "Reopened")} className="link-btn text-red-600">Reopen</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={saveEdit} className="card w-full max-w-md p-6 shadow-xl">
            <h2 className="text-lg font-bold">Adjust {edit.employeeName}</h2>
            <p className="text-sm text-slate-500">Earned {money(edit.earned)}</p>
            <label className="label mt-4">Bonus</label>
            <input type="number" min={0} step="any" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} className="field" />
            <label className="label mt-3">Deduction (advance, fine)</label>
            <input type="number" min={0} step="any" value={form.deduction} onChange={(e) => setForm({ ...form, deduction: e.target.value })} className="field" />
            <label className="label mt-3">Note</label>
            <input value={form.note} maxLength={300} onChange={(e) => setForm({ ...form, note: e.target.value })} className="field" placeholder="Advance given on 5th" />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEdit(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}