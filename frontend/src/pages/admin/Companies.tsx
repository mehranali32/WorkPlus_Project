import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { superadminService } from "../../services/superadminService";
import type { CompanyRow } from "../../services/superadminService";
import { getErrorMessage } from "../../services/api";

const badge: Record<string, string> = {
  pending: "bg-gray-200 text-gray-700",
  awaiting_approval: "bg-yellow-100 text-yellow-800",
  active: "bg-green-100 text-green-800",
  suspended: "bg-red-100 text-red-800",
};

export default function Companies() {
  const [status, setStatus] = useState("awaiting_approval");
  const [rows, setRows] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    superadminService
      .list(status || undefined)
      .then(setRows)
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(load, [load]);

  const change = async (c: CompanyRow, next: "active" | "suspended") => {
    if (next === "suspended" && !window.confirm(`Suspend ${c.name}? Nobody in it can sign in.`)) return;
    try {
      await superadminService.setStatus(c._id, next);
      toast.success(next === "active" ? "Company approved" : "Company suspended");
      load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Companies</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-gray-300 p-2.5 text-sm">
          <option value="awaiting_approval">Waiting for approval</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending">Email not verified</option>
          <option value="">All</option>
        </select>
      </div>

      <div className="mt-4 space-y-3">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">No companies here.</p>
        ) : (
          rows.map((c) => (
            <div key={c._id} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">
                    {c.name} <span className="font-mono text-xs font-normal text-gray-500">{c.code}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {c.admin ? `${c.admin.fullName} · ${c.admin.email}` : "No admin"} · {c.employees} employee(s)
                  </div>
                  <div className="text-xs text-gray-500">Registered {new Date(c.createdAt).toLocaleDateString()}</div>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[c.status]}`}>{c.status.replace("_", " ")}</span>
              </div>
              <div className="mt-3 flex gap-3">
                {c.status === "awaiting_approval" && (
                  <button onClick={() => change(c, "active")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Approve</button>
                )}
                {c.status === "suspended" && (
                  <button onClick={() => change(c, "active")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Reactivate</button>
                )}
                {(c.status === "active" || c.status === "awaiting_approval") && (
                  <button onClick={() => change(c, "suspended")} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
                    {c.status === "active" ? "Suspend" : "Reject"}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}