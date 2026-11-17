import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { leaveService } from "../../services/leaveService";
import { getErrorMessage } from "../../services/api";
import type { LeaveRequest } from "../../types";

const badge: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-200 text-gray-700",
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const input = "w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500";

export default function Leaves() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ type: "casual", startDate: today(), endDate: today(), reason: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    leaveService
      .mine()
      .then(setLeaves)
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await leaveService.create({ ...form, reason: form.reason.trim() });
      toast.success("Leave request sent");
      setForm({ ...form, reason: "" });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id: string) => {
    if (!window.confirm("Cancel this request?")) return;
    try {
      await leaveService.cancel(id);
      toast.success("Request cancelled");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="rounded-xl bg-white p-5 shadow-sm">
        <h1 className="text-xl font-bold">Request leave</h1>
        <p className="mt-1 text-sm text-gray-500">Approved leave days are unpaid unless your admin decides otherwise.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <select className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="annual">Annual</option>
              <option value="emergency">Emergency</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">From</label>
            <input className={input} type="date" min={today()} value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: e.target.value > form.endDate ? e.target.value : form.endDate })} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">To</label>
            <input className={input} type="date" min={form.startDate} value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
          </div>
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-sm font-medium">Reason</label>
          <textarea className={input} rows={3} minLength={5} maxLength={500} value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
        </div>

        <button type="submit" disabled={busy}
          className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
          {busy ? "Sending..." : "Send request"}
        </button>
      </form>

      <div>
        <h2 className="text-lg font-semibold">My requests</h2>
        <div className="mt-2 divide-y rounded-xl bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-gray-500">Loading...</p>
          ) : leaves.length === 0 ? (
            <p className="p-5 text-sm text-gray-500">No requests yet.</p>
          ) : (
            leaves.map((l) => (
              <div key={l._id} className="p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium capitalize">
                    {l.type} · {l.startDate} to {l.endDate} ({l.days} day{l.days > 1 ? "s" : ""})
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[l.status]}`}>{l.status}</span>
                </div>
                <p className="mt-1 text-gray-600">{l.reason}</p>
                {l.reviewNote && <p className="mt-1 text-xs text-gray-500">Admin note: {l.reviewNote}</p>}
                {l.status === "pending" && (
                  <button onClick={() => cancel(l._id)} className="mt-2 text-red-600 hover:underline">Cancel request</button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}