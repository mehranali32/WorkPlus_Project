import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { adminService } from "../services/adminService";
import { getErrorMessage } from "../services/api";
import type { AdminLeave, LeaveBalance } from "../types";

interface Props {
  leave: AdminLeave;
  onClose: () => void;
  onDone: () => void;
}

export default function LeaveReviewModal({ leave, onClose, onDone }: Props) {
  const [balance, setBalance] = useState<LeaveBalance | null>(null);
  const [paid, setPaid] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!leave.userId) return;
    adminService
      .leaveBalance(leave.userId._id, leave.startDate.slice(0, 4))
      .then((b) => {
        setBalance(b);
        setPaid(b.remaining >= leave.days); // paid by default when the balance allows
      })
      .catch(() => setBalance(null));
  }, [leave]);

  const canPay = balance !== null && balance.remaining >= leave.days;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminService.reviewLeave(leave._id, "approved", note.trim() || undefined, paid);
      toast.success("Leave approved");
      onDone();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={submit} className="card w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-bold">Approve leave</h2>
        <p className="mt-1 text-sm text-slate-500">
          {leave.userId?.fullName} · {leave.startDate} to {leave.endDate} ({leave.days} day{leave.days > 1 ? "s" : ""})
        </p>

        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
          {balance
            ? `Paid leave ${balance.year}: ${balance.remaining} of ${balance.allowance} day(s) left.`
            : "Could not load the paid leave balance."}
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={paid} disabled={!canPay} onChange={(e) => setPaid(e.target.checked)} />
          Paid leave (the days are paid in salary)
        </label>
        {!canPay && <p className="mt-1 text-xs text-slate-500">Not enough paid days left, so this leave will be unpaid. You can still pay a day with "Adjust pay".</p>}

        <label className="label mt-4">Note for the employee (optional)</label>
        <input className="field" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={busy} className="btn-success">{busy ? "Saving..." : "Approve"}</button>
        </div>
      </form>
    </div>
  );
}