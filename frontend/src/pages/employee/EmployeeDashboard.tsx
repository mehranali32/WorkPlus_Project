import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { attendanceService } from "../../services/attendanceService";
import { getErrorMessage } from "../../services/api";
import { getPosition } from "../../utils/location";
import type { TodayData } from "../../types";

const time = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

const badge: Record<string, string> = {
  present: "bg-green-100 text-green-800",
  late: "bg-yellow-100 text-yellow-800",
  rejected: "bg-red-100 text-red-800",
  pending: "bg-slate-200 text-slate-700",
  absent: "bg-red-100 text-red-800",
};

const errText = (err: unknown) => (err instanceof Error && !("response" in err) ? err.message : getErrorMessage(err));

export default function EmployeeDashboard() {
  const [data, setData] = useState<TodayData | null>(null);
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    attendanceService
      .today()
      .then((d) => {
        setData(d);
        setProblem("");
      })
      .catch((err) => setProblem(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const checkIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const pos = await getPosition();
      toast.success(await attendanceService.checkIn(code, pos));
      setCode("");
      load();
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setBusy(false);
    }
  };

  const checkOut = async () => {
    setBusy(true);
    try {
      const pos = await getPosition();
      toast.success(await attendanceService.checkOut(pos));
      load();
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;
  if (problem || !data) {
    return <p className="rounded-xl bg-yellow-50 p-6 text-sm text-yellow-800">{problem || "Could not load."}</p>;
  }

  const { attendance, workplace } = data;

  return (
    <div className="space-y-4">
      <div className="card bg-gradient-to-br from-blue-600 to-indigo-600 p-5 text-white">
        <div className="text-sm opacity-80">{data.date}</div>
        <h1 className="text-xl font-bold">{workplace.name}</h1>
        <p className="mt-1 text-sm opacity-90">
          Open {workplace.openTime} to {workplace.closeTime} · late after {workplace.lateAfter} · within {workplace.radiusMeters} m
        </p>
      </div>

      {attendance ? (
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Today's attendance</h2>
            <span className={`pill ${badge[attendance.status]}`}>{attendance.status}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Checked in</div>
              <div className="text-xl font-semibold">{time(attendance.checkInAt)}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-xs text-slate-500">Checked out</div>
              <div className="text-xl font-semibold">{time(attendance.checkOutAt)}</div>
            </div>
          </div>
          {attendance.reviewNote && <p className="mt-3 text-sm text-slate-600">Admin note: {attendance.reviewNote}</p>}
          {!attendance.checkOutAt && attendance.status !== "rejected" && (
            <button onClick={checkOut} disabled={busy} className="btn-secondary mt-4 w-full py-3">
              {busy ? "Checking location..." : "Check out"}
            </button>
          )}
        </div>
      ) : !data.isWorkingDay ? (
        <p className="card p-6 text-center text-slate-600">Today is not a working day.</p>
      ) : !data.windowOpen ? (
        <p className="card p-6 text-center text-slate-600">
          Attendance is closed right now. It is open from {workplace.openTime} to {workplace.closeTime}.
        </p>
      ) : (
        <form onSubmit={checkIn} className="card p-5">
          <h2 className="font-semibold">Mark attendance</h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter the 6-digit code shown on the screen at your workplace (or given by your admin). Allow location when the browser asks.
          </p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            required
            pattern="\d{6}"
            className="field mt-4 py-3 text-center font-mono text-2xl tracking-[0.4em]"
          />
          <button type="submit" disabled={busy || code.length !== 6} className="btn-primary mt-3 w-full py-3">
            {busy ? "Checking location..." : "Check in"}
          </button>
        </form>
      )}
    </div>
  );
}