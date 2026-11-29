// import { useCallback, useEffect, useState } from "react";
// import type { FormEvent } from "react";
// import { Link, useSearchParams } from "react-router";
// import toast from "react-hot-toast";
// import StatCard from "../../components/StatCard";
// import { payrollService } from "../../services/payrollService";
// import { getErrorMessage } from "../../services/api";
// import { downloadCsv } from "../../utils/csv";
// import { money } from "../../utils/format";
// import type { PayrollRecord } from "../../types";




// // Default: last month (a month can only be closed after it ends)
// const lastMonth = () => {
//   const d = new Date();
//   d.setDate(1);
//   d.setMonth(d.getMonth() - 1);
//   return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
// };

// const thisMonth = () => {
//   const d = new Date();
//   return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
// };

// export default function Payroll() {
//   const [params, setParams] = useSearchParams();
//   const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.get("month") ?? "") ? (params.get("month") as string) : lastMonth();
//   const setMonth = (m: string) => setParams({ month: m }, { replace: true });
//   const [records, setRecords] = useState<PayrollRecord[]>([]);
//   const [totals, setTotals] = useState({ earned: 0, bonus: 0, deduction: 0, netPay: 0 });
//   const [skipped, setSkipped] = useState<{ name: string; reason: string }[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [closing, setClosing] = useState(false);
//   const [edit, setEdit] = useState<PayrollRecord | null>(null);
//   const [form, setForm] = useState({ bonus: "0", deduction: "0", note: "" });

//   const load = useCallback(() => {
//     setLoading(true);
//     payrollService
//       .list(month)
//       .then((d) => {
//         setRecords(d.records);
//         setTotals(d.totals);
//       })
//       .catch((e) => toast.error(getErrorMessage(e)))
//       .finally(() => setLoading(false));
//   }, [month]);

//   useEffect(() => {
//     setSkipped([]);
//     load();
//   }, [load]);

//   const close = async () => {
//     if (!window.confirm(`Close ${month}? Salaries for this month will be frozen into payslips.`)) return;
//     setClosing(true);
//     try {
//       const r = await payrollService.close(month);
//       toast.success(r.message);
//       setSkipped(r.skipped);
//       load();
//     } catch (e) {
//       toast.error(getErrorMessage(e));
//     } finally {
//       setClosing(false);
//     }
//   };

//   const run = async (fn: () => Promise<void>, ok: string) => {
//     try {
//       await fn();
//       toast.success(ok);
//       load();
//     } catch (e) {
//       toast.error(getErrorMessage(e));
//     }
//   };

//   const exportCsv = () =>
//     downloadCsv(`payroll-${month}.csv`, [
//       ["Employee ID", "Name", "Position", "Earned", "Bonus", "Deduction", "Net pay", "Status"],
//       ...records.map((r) => [r.employeeCode ?? "", r.employeeName, r.position ?? "", r.earned, r.bonus, r.deduction, r.netPay, r.status]),
//     ]);

//   const openEdit = (r: PayrollRecord) => {
//     setEdit(r);
//     setForm({ bonus: String(r.bonus), deduction: String(r.deduction), note: r.adjustNote ?? "" });
//   };

//   const saveEdit = async (e: FormEvent) => {
//     e.preventDefault();
//     if (!edit) return;
//     await run(
//       () =>
//         payrollService.adjust(edit._id, {
//           bonus: Number(form.bonus) || 0,
//           deduction: Number(form.deduction) || 0,
//           ...(form.note.trim() ? { note: form.note.trim() } : {}),
//         }),
//       "Payslip updated"
//     );
//     setEdit(null);
//   };

//   return (
//     <div>
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <h1 className="text-2xl font-bold">Payroll</h1>
//         <div className="flex flex-wrap gap-3">
//                    <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field w-auto" />
//           <button onClick={() => setMonth(lastMonth())} className="btn-secondary">Last month</button>
//           <button onClick={() => setMonth(thisMonth())} className="btn-secondary">This month</button>
//         </div>
//       </div>

//       <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
//         <StatCard label="Earned" value={money(totals.earned)} />
//         <StatCard label="Bonus" value={money(totals.bonus)} color="text-green-700" />
//         <StatCard label="Deductions" value={money(totals.deduction)} color="text-red-600" />
//         <StatCard label="Net to pay" value={money(totals.netPay)} color="text-blue-700" />
//       </div>

//       {skipped.length > 0 && (
//         <div className="mt-4 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
//           <b>Skipped:</b>
//           <ul className="mt-1 list-disc pl-5">
//             {skipped.map((s) => <li key={s.name}>{s.name}: {s.reason}</li>)}
//           </ul>
//         </div>
//       )}

//       <div className="card mt-4 overflow-x-auto">
//         <table className="w-full text-left text-sm">
//           <thead className="bg-slate-50">
//             <tr>
//               <th className="th">Employee</th>
//               <th className="th text-right">Earned</th>
//               <th className="th text-right">Bonus</th>
//               <th className="th text-right">Deduction</th>
//               <th className="th text-right">Net</th>
//               <th className="th">Status</th>
//               <th className="th text-right">Actions</th>
//             </tr>
//           </thead>
//           <tbody className="divide-y divide-slate-100">
//             {loading ? (
//               <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Loading...</td></tr>
//             ) : records.length === 0 ? (
//               <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Nothing closed for {month}. Click "Close month".</td></tr>
//             ) : (
//               records.map((r) => (
//                 <tr key={r._id} className="hover:bg-slate-50">
//                   <td className="px-4 py-3">
//                     <div className="font-medium">{r.employeeName}</div>
//                     <div className="text-xs text-slate-500">{r.employeeCode}</div>
//                   </td>
//                   <td className="px-4 py-3 text-right">{money(r.earned)}</td>
//                   <td className="px-4 py-3 text-right">{money(r.bonus)}</td>
//                   <td className="px-4 py-3 text-right">{money(r.deduction)}</td>
//                   <td className="px-4 py-3 text-right font-semibold">{money(r.netPay)}</td>
//                   <td className="px-4 py-3">
//                     <span className={`pill ${r.status === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>{r.status}</span>
//                   </td>
//                   <td className="whitespace-nowrap px-4 py-3 text-right">
//                     <Link to={`/admin/payslip/${r._id}`} className="link-btn mr-3 text-blue-600">Payslip</Link>
//                     {r.status === "closed" && (
//                       <>
//                         <button onClick={() => openEdit(r)} className="link-btn mr-3 text-blue-600">Adjust</button>
//                         <button onClick={() => window.confirm("Mark as paid? This locks the payslip.") && run(() => payrollService.pay(r._id), "Marked as paid")} className="link-btn mr-3 text-green-700">Mark paid</button>
//                         <button onClick={() => window.confirm("Reopen? The payslip is deleted so you can recalculate.") && run(() => payrollService.reopen(r._id), "Reopened")} className="link-btn text-red-600">Reopen</button>
//                       </>
//                     )}
//                   </td>
//                 </tr>
//               ))
//             )}
//           </tbody>
//         </table>
//       </div>

//       {edit && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
//           <form onSubmit={saveEdit} className="card w-full max-w-md p-6 shadow-xl">
//             <h2 className="text-lg font-bold">Adjust {edit.employeeName}</h2>
//             <p className="text-sm text-slate-500">Earned {money(edit.earned)}</p>
//             <label className="label mt-4">Bonus</label>
//             <input type="number" min={0} step="any" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} className="field" />
//             <label className="label mt-3">Deduction (advance, fine)</label>
//             <input type="number" min={0} step="any" value={form.deduction} onChange={(e) => setForm({ ...form, deduction: e.target.value })} className="field" />
//             <label className="label mt-3">Note</label>
//             <input value={form.note} maxLength={300} onChange={(e) => setForm({ ...form, note: e.target.value })} className="field" placeholder="Advance given on 5th" />
//             <div className="mt-5 flex justify-end gap-2">
//               <button type="button" onClick={() => setEdit(null)} className="btn-secondary">Cancel</button>
//               <button type="submit" className="btn-primary">Save</button>
//             </div>
//           </form>
//         </div>
//       )}
//     </div>
//   );
// }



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

// Default: last month because a month can only be closed after it ends.
const lastMonth = () => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - 1);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const thisMonth = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

export default function Payroll() {
  const [params, setParams] = useSearchParams();

  const monthParam = params.get("month") ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)
    ? monthParam
    : lastMonth();

  const setMonth = (value: string) => {
    setParams({ month: value }, { replace: true });
  };

  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [totals, setTotals] = useState({
    earned: 0,
    bonus: 0,
    deduction: 0,
    netPay: 0,
  });

  const [skipped, setSkipped] = useState<
    { name: string; reason: string }[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [edit, setEdit] = useState<PayrollRecord | null>(null);

  const [form, setForm] = useState({
    bonus: "0",
    deduction: "0",
    note: "",
  });

  // Load payroll records.
  const load = useCallback(() => {
    setLoading(true);

    payrollService
      .list(month)
      .then((data) => {
        setRecords(data.records);
        setTotals(data.totals);
      })
      .catch((error) => {
        toast.error(getErrorMessage(error));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [month]);

  useEffect(() => {
    setSkipped([]);
    load();
  }, [load]);

  // Close the selected payroll month.
  const close = async () => {
    if (closing || loading) return;

    const confirmed = window.confirm(
      `Close ${month}? Salaries for this month will be frozen into payslips.`
    );

    if (!confirmed) return;

    setClosing(true);

    try {
      const result = await payrollService.close(month);

      toast.success(result.message);
      setSkipped(result.skipped);

      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setClosing(false);
    }
  };

  // Reusable action handler.
  const run = async (fn: () => Promise<void>, successMessage: string) => {
    try {
      await fn();
      toast.success(successMessage);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  // Export payroll records as CSV.
  const exportCsv = () => {
    if (records.length === 0) {
      toast.error("No payroll records available to export.");
      return;
    }

    downloadCsv(`payroll-${month}.csv`, [
      [
        "Employee ID",
        "Name",
        "Position",
        "Earned",
        "Bonus",
        "Deduction",
        "Net Pay",
        "Status",
      ],
      ...records.map((record) => [
        record.employeeCode ?? "",
        record.employeeName,
        record.position ?? "",
        record.earned,
        record.bonus,
        record.deduction,
        record.netPay,
        record.status,
      ]),
    ]);
  };

  // Open adjustment modal.
  const openEdit = (record: PayrollRecord) => {
    setEdit(record);

    setForm({
      bonus: String(record.bonus),
      deduction: String(record.deduction),
      note: record.adjustNote ?? "",
    });
  };

  // Save payroll adjustments.
  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!edit || saving) return;

    const bonus = Number(form.bonus);
    const deduction = Number(form.deduction);

    if (
      !Number.isFinite(bonus) ||
      !Number.isFinite(deduction) ||
      bonus < 0 ||
      deduction < 0
    ) {
      toast.error("Enter valid non-negative bonus and deduction amounts.");
      return;
    }

    setSaving(true);

    try {
      await payrollService.adjust(edit._id, {
        bonus,
        deduction,
        ...(form.note.trim()
          ? { note: form.note.trim() }
          : {}),
      });

      toast.success("Payslip updated successfully.");
      setEdit(null);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Payroll</h1>

        <div className="flex flex-wrap gap-3">
          <input
            type="month"
            value={month}
            onChange={(event) =>
              event.target.value && setMonth(event.target.value)
            }
            className="field w-auto"
            aria-label="Select payroll month"
          />

          <button
            type="button"
            onClick={() => setMonth(lastMonth())}
            className="btn-secondary"
          >
            Last month
          </button>

          <button
            type="button"
            onClick={() => setMonth(thisMonth())}
            className="btn-secondary"
          >
            This month
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || records.length === 0}
            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Export CSV
          </button>

          <button
            type="button"
            onClick={close}
            disabled={closing || loading}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {closing ? "Closing..." : "Close month"}
          </button>
        </div>
      </div>

      {/* Payroll statistics */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Earned" value={money(totals.earned)} />

        <StatCard
          label="Bonus"
          value={money(totals.bonus)}
          color="text-green-700"
        />

        <StatCard
          label="Deductions"
          value={money(totals.deduction)}
          color="text-red-600"
        />

        <StatCard
          label="Net to pay"
          value={money(totals.netPay)}
          color="text-blue-700"
        />
      </div>

      {/* Skipped employees */}
      {skipped.length > 0 && (
        <div className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
          <b>Skipped employees:</b>

          <ul className="mt-1 list-disc pl-5">
            {skipped.map((item) => (
              <li key={item.name}>
                {item.name}: {item.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Payroll table */}
      <div className="card overflow-x-auto">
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
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Loading payroll records...
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Nothing closed for {month}. Click "Close month" if
                  the selected month has ended.
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">
                      {record.employeeName}
                    </div>

                    <div className="text-xs text-slate-500">
                      {record.employeeCode}
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right">
                    {money(record.earned)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    {money(record.bonus)}
                  </td>

                  <td className="px-4 py-3 text-right">
                    {money(record.deduction)}
                  </td>

                  <td className="px-4 py-3 text-right font-semibold">
                    {money(record.netPay)}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`pill ${
                        record.status === "paid"
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {record.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      to={`/admin/payslip/${record._id}`}
                      className="link-btn mr-3 text-blue-600"
                    >
                      Payslip
                    </Link>

                    {record.status === "closed" && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(record)}
                          className="link-btn mr-3 text-blue-600"
                        >
                          Adjust
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            window.confirm(
                              "Mark as paid? This locks the payslip."
                            ) &&
                            run(
                              () => payrollService.pay(record._id),
                              "Marked as paid"
                            )
                          }
                          className="link-btn mr-3 text-green-700"
                        >
                          Mark paid
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            window.confirm(
                              "Reopen? The payslip is deleted so you can recalculate."
                            ) &&
                            run(
                              () => payrollService.reopen(record._id),
                              "Reopened"
                            )
                          }
                          className="link-btn text-red-600"
                        >
                          Reopen
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Adjustment modal */}
      {edit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveEdit}
            className="card w-full max-w-md p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold">
              Adjust {edit.employeeName}
            </h2>

            <p className="text-sm text-slate-500">
              Earned: {money(edit.earned)}
            </p>

            <label className="label mt-4">Bonus</label>

            <input
              type="number"
              min={0}
              step="any"
              value={form.bonus}
              onChange={(event) =>
                setForm({ ...form, bonus: event.target.value })
              }
              className="field"
              required
            />

            <label className="label mt-3">
              Deduction (advance, fine)
            </label>

            <input
              type="number"
              min={0}
              step="any"
              value={form.deduction}
              onChange={(event) =>
                setForm({ ...form, deduction: event.target.value })
              }
              className="field"
              required
            />

            <label className="label mt-3">Note</label>

            <input
              value={form.note}
              maxLength={300}
              onChange={(event) =>
                setForm({ ...form, note: event.target.value })
              }
              className="field"
              placeholder="Advance given on 5th"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEdit(null)}
                disabled={saving}
                className="btn-secondary"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="btn-primary disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
