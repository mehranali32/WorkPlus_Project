import { useEffect, useState } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { payrollService } from "../../services/payrollService";
import { getErrorMessage } from "../../services/api";
import { money } from "../../utils/format";
import type { PayrollRecord } from "../../types";

export default function Payslips() {
  const [items, setItems] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    payrollService
      .mine()
      .then(setItems)
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">My payslips</h1>
      <div className="card mt-4 divide-y divide-slate-100">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Loading...</p>
        ) : items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No payslips yet. They appear after your admin closes a month.</p>
        ) : (
          items.map((p) => (
            <Link key={p._id} to={`/employee/payslip/${p._id}`} className="flex items-center justify-between p-4 text-sm transition hover:bg-slate-50">
              <div>
                <div className="font-medium">{p.month}</div>
                <span className={`pill mt-1 ${p.status === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
                  {p.status === "paid" ? "Paid" : "Not paid yet"}
                </span>
              </div>
              <div className="text-lg font-semibold">{money(p.netPay)}</div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}