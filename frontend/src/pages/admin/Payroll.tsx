import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { payrollService } from "../../services/payrollService";
import { getErrorMessage } from "../../services/api";
import { money } from "../../utils/format";
import type { PayrollRecord } from "../../types";

// Default: last month (a month can only be closed after it ends)
const lastMonth = () => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export default function Payroll() {
  const [month, setMonth] = useState(lastMonth());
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
        <div className="flex gap-3">
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="rounded-lg border border-gray-300 p-2 text-sm" />
          <button onClick={close} disabled={closing} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
            {closing ? "Closing..." : "Close month"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {([["Earned", totals.earned], ["Bonus", totals.bonus], ["Deductions", totals.deduction], ["Net to pay", totals.netPay]] as const).map(([label, v]) => (
          <div key={label} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="text-xs text-gray-500">{label}</div>
            <div className="text-xl font-bold">{money(v)}</div>
          </div>
        ))}
      </div>

      {skipped.length > 0 && (
        <div className="mt-4 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
          <b>Skipped:</b>
          <ul className="mt-1 list-disc pl-5">
            {skipped.map((s) => (
              <li key={s.name}>{s.name}: {s.reason}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3 text-right">Earned</th>
              <th className="px-4 py-3 text-right">Bonus</th>
              <th className="px-4 py-3 text-right">Deduction</th>
              <th className="px-4 py-3 text-right">Net</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">Nothing closed for {month}. Click "Close month".</td></tr>
            ) : (
              records.map((r) => (
                <tr key={r._id}>
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.employeeName}</div>
                    <div className="text-xs text-gray-500">{r.employeeCode}</div>
                  </td>
                  <td className="px-4 py-3 text-right">{money(r.earned)}</td>
                  <td className="px-4 py-3 text-right">{money(r.bonus)}</td>
                  <td className="px-4 py-3 text-right">{money(r.deduction)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{money(r.netPay)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.status === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>{r.status}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link to={`/admin/payslip/${r._id}`} className="mr-3 text-blue-600 hover:underline">Payslip</Link>
                    {r.status === "closed" && (
                      <>
                        <button onClick={() => openEdit(r)} className="mr-3 text-blue-600 hover:underline">Adjust</button>
                        <button onClick={() => window.confirm("Mark as paid? This locks the payslip.") && run(() => payrollService.pay(r._id), "Marked as paid")} className="mr-3 text-green-700 hover:underline">Mark paid</button>
                        <button onClick={() => window.confirm("Reopen? The payslip is deleted so you can recalculate.") && run(() => payrollService.reopen(r._id), "Reopened")} className="text-red-600 hover:underline">Reopen</button>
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
          <form onSubmit={saveEdit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">Adjust {edit.employeeName}</h2>
            <p className="text-sm text-gray-500">Earned {money(edit.earned)}</p>
            <label className="mb-1 mt-4 block text-sm font-medium">Bonus</label>
            <input type="number" min={0} step="any" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} className="w-full rounded-lg border border-gray-300 p-2.5 text-sm" />
            <label className="mb-1 mt-3 block text-sm font-medium">Deduction (advance, fine)</label>
            <input type="number" min={0} step="any" value={form.deduction} onChange={(e) => setForm({ ...form, deduction: e.target.value })} className="w-full rounded-lg border border-gray-300 p-2.5 text-sm" />
            <label className="mb-1 mt-3 block text-sm font-medium">Note</label>
            <input value={form.note} maxLength={300} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full rounded-lg border border-gray-300 p-2.5 text-sm" placeholder="Advance given on 5th" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setEdit(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
              <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}