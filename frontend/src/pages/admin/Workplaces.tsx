import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { HiPlus } from "react-icons/hi";
import WorkplaceModal from "../../components/WorkplaceModal";
import { workplaceService } from "../../services/workplaceService";
import { getErrorMessage } from "../../services/api";
import type { Workplace } from "../../types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Workplaces() {
  const [items, setItems] = useState<Workplace[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ workplace?: Workplace } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    workplaceService
      .list()
      .then(setItems)
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const toggle = async (w: Workplace) => {
    const next = w.status === "active" ? "inactive" : "active";
    if (next === "inactive" && !window.confirm(`Deactivate ${w.name}? Employees there can't check in.`)) return;
    try {
      await workplaceService.update(w._id, { status: next });
      toast.success(next === "active" ? "Workplace activated" : "Workplace deactivated");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Workplaces</h1>
        <button
          onClick={() => setModal({})}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <HiPlus size={18} /> New workplace
        </button>
      </div>

      {loading ? (
        <p className="mt-6 text-gray-500">Loading...</p>
      ) : items.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
          No workplaces yet. Create one so employees can mark attendance.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((w) => (
            <div key={w._id} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{w.name}</div>
                  {w.address && <div className="text-xs text-gray-500">{w.address}</div>}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    w.status === "active" ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {w.status}
                </span>
              </div>

              <dl className="mt-3 space-y-1 text-sm text-gray-700">
                <div>Hours: {w.openTime} to {w.closeTime} (late after {w.lateAfter})</div>
                <div>Radius: {w.radiusMeters} m</div>
                <div>Days: {w.workingDays.map((d) => DAYS[d]).join(", ")}</div>
                <div>Pay: full day {w.fullDayHours} h, half day {w.halfDayHours} h</div>
                <div>Employees: {w.employeeCount ?? 0}</div>
              </dl>

              <div className="mt-4 flex gap-4 text-sm">
                <button onClick={() => setModal({ workplace: w })} className="text-blue-600 hover:underline">
                  Edit
                </button>
                <button
                  onClick={() => toggle(w)}
                  className={w.status === "active" ? "text-red-600 hover:underline" : "text-green-700 hover:underline"}
                >
                  {w.status === "active" ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && <WorkplaceModal workplace={modal.workplace} onClose={() => setModal(null)} onSaved={load} />}
    </div>
  );
}