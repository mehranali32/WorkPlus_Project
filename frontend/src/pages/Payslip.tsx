import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { useAuth } from "../context/AuthContext";
import { payrollService } from "../services/payrollService";
import { getErrorMessage } from "../services/api";
import { fractionColor, money, salaryLabel } from "../utils/format";
import type { PayrollRecord } from "../types";

export default function Payslip() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const [rec, setRec] = useState<PayrollRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = user?.role === "admin" ? payrollService.get : payrollService.mineOne;
    load(id).then(setRec).catch((e) => setError(getErrorMessage(e)));
  }, [id, user?.role]);

  if (error) return <p className="rounded-xl bg-yellow-50 p-6 text-sm text-yellow-800">{error}</p>;
  if (!rec) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <button onClick={() => window.print()} className="mb-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white print:hidden">
        Print / Save as PDF
      </button>

      <div className="rounded-xl bg-white p-6 shadow-sm print:shadow-none">
        <div className="flex justify-between border-b pb-4">
          <div>
            <div className="text-xl font-bold text-blue-700">{rec.companyName}</div>
            <div className="text-sm text-gray-500">Payslip for {rec.month}</div>
          </div>
          <div className={`h-fit rounded-full px-3 py-1 text-xs font-medium ${rec.status === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
            {rec.status === "paid" ? `Paid ${rec.paidAt ? new Date(rec.paidAt).toLocaleDateString() : ""}` : "Not paid yet"}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div>Name: <b>{rec.employeeName}</b></div>
          <div>ID: <b>{rec.employeeCode}</b></div>
          <div>Position: <b>{rec.position || "—"}</b></div>
          <div>Department: <b>{rec.department || "—"}</b></div>
          <div>Daily rate: <b>{money(rec.dailyRate)}</b></div>
          <div>Paid days: <b>{rec.earnedDays} of {rec.workingDays}</b></div>
        </div>

        <table className="mt-5 w-full text-sm">
          <tbody className="divide-y">
            <tr><td className="py-2">Earned from attendance</td><td className="py-2 text-right">{money(rec.earned)}</td></tr>
            <tr><td className="py-2">Bonus</td><td className="py-2 text-right text-green-700">+ {money(rec.bonus)}</td></tr>
            <tr><td className="py-2">Deduction{rec.adjustNote ? ` (${rec.adjustNote})` : ""}</td><td className="py-2 text-right text-red-600">− {money(rec.deduction)}</td></tr>
            <tr className="text-base font-bold"><td className="py-3">Net pay</td><td className="py-3 text-right">{money(rec.netPay)}</td></tr>
          </tbody>
        </table>

        <h3 className="mb-2 mt-6 text-sm font-semibold">Day by day</h3>
        <table className="w-full text-left text-xs">
          <tbody className="divide-y">
            {rec.days?.map((d) => (
              <tr key={d.date}>
                <td className="py-1.5">{d.date}</td>
                <td className={`py-1.5 ${fractionColor(d.fraction)}`}>
                  {salaryLabel[d.status] ?? d.status}
                  {d.note ? ` · ${d.note}` : ""}
                </td>
                <td className="py-1.5 text-right">{d.amount === null ? "—" : money(d.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}