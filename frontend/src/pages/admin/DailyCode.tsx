import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { codeService, workplaceService } from "../../services/workplaceService";
import { getErrorMessage } from "../../services/api";
import type { ActiveCode, Workplace } from "../../types";

const fmt = (iso: string) => new Date(iso).toLocaleString();

export default function DailyCode() {
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);
  const [workplaceId, setWorkplaceId] = useState("");
  const [hours, setHours] = useState("12");
  const [generated, setGenerated] = useState<{ code: string; workplace: string; expiresAt: string } | null>(null);
  const [active, setActive] = useState<ActiveCode[]>([]);
  const [busy, setBusy] = useState(false);

  const loadActive = useCallback(() => {
    codeService.active().then(setActive).catch(() => setActive([]));
  }, []);

  useEffect(() => {
    workplaceService
      .list()
      .then((list) => {
        const usable = list.filter((w) => w.status === "active");
        setWorkplaces(usable);
        if (usable.length) setWorkplaceId(usable[0]._id);
      })
      .catch((err) => toast.error(getErrorMessage(err)));
    loadActive();
  }, [loadActive]);

  const generate = async () => {
    if (!workplaceId) return toast.error("Choose a workplace");
    const validForHours = Math.round(Number(hours));
    if (!(validForHours >= 1 && validForHours <= 24)) return toast.error("Hours must be 1 to 24");
    setBusy(true);
    try {
      const res = await codeService.generate(workplaceId, validForHours);
      setGenerated({ code: res.code, workplace: res.workplace, expiresAt: res.expiresAt });
      loadActive();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated.code);
      toast.success("Code copied");
    } catch {
      toast.error("Could not copy. Select the code and copy it by hand.");
    }
  };

  const deactivate = async (id: string) => {
    try {
      await codeService.deactivate(id);
      toast.success("Code deactivated");
      setGenerated(null);
      loadActive();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Daily code</h1>
      <p className="mt-1 text-sm text-slate-500">
        Employees need a 6-digit code to check in. Generating a new one cancels the old one for that workplace.
      </p>

      {workplaceId && (
        <Link to={`/admin/display/${workplaceId}`} target="_blank" className="btn-secondary mt-3 border-blue-600 text-blue-700">
          Open display screen (auto-changing code)
        </Link>
      )}

      {workplaces.length === 0 ? (
        <p className="card mt-6 p-6 text-slate-500">Create an active workplace first (Workplaces page).</p>
      ) : (
        <div className="card mt-4 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label">Workplace</label>
              <select value={workplaceId} onChange={(e) => setWorkplaceId(e.target.value)} className="field">
                {workplaces.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Valid for (hours)</label>
              <input type="number" min={1} max={24} value={hours} onChange={(e) => setHours(e.target.value)} className="field" />
            </div>
          </div>
          <button onClick={generate} disabled={busy} className="btn-primary mt-4">{busy ? "Generating..." : "Generate code"}</button>
        </div>
      )}

      {generated && (
        <div className="mt-4 rounded-2xl border-2 border-blue-200 bg-blue-50 p-6 text-center">
          <div className="text-sm text-slate-600">Code for {generated.workplace}</div>
          <div className="my-3 font-mono text-4xl font-bold tracking-[0.25em] text-blue-700 sm:text-5xl">{generated.code}</div>
          <div className="text-xs text-slate-600">Expires {fmt(generated.expiresAt)}</div>
          <button onClick={copy} className="btn-secondary mt-4">Copy code</button>
          <p className="mt-3 text-xs text-red-600">Shown only once. If you lose it, generate a new one.</p>
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Active codes</h2>
      <div className="card mt-2 divide-y divide-slate-100">
        {active.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No active codes.</p>
        ) : (
          active.map((c) => (
            <div key={c._id} className="flex items-center justify-between gap-3 p-4 text-sm">
              <div>
                <div className="font-medium">{c.workplaceId?.name ?? "Unknown workplace"}</div>
                <div className="text-xs text-slate-500">Expires {fmt(c.expiresAt)}</div>
              </div>
              <button onClick={() => deactivate(c._id)} className="link-btn text-red-600">Deactivate</button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}