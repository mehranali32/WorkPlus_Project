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
      <p className="mt-1 text-sm text-gray-500">
        Employees need this 6-digit code to check in. Generating a new one cancels the old one for that workplace.
      </p>

      {/* Opens the full-screen page whose code changes by itself every 2 minutes */}
      {workplaceId && (
        <Link
          to={`/admin/display/${workplaceId}`}
          target="_blank"
          className="mt-3 inline-block rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
        >
          Open display screen (auto-changing code)
        </Link>
      )}

      {workplaces.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white p-6 text-gray-500 shadow-sm">
          Create an active workplace first (Workplaces page).
        </p>
      ) : (
        <div className="mt-4 rounded-xl bg-white p-5 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Workplace</label>
              <select
                value={workplaceId}
                onChange={(e) => setWorkplaceId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              >
                {workplaces.map((w) => (
                  <option key={w._id} value={w._id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Valid for (hours)</label>
              <input
                type="number"
                min={1}
                max={24}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              />
            </div>
          </div>
          <button
            onClick={generate}
            disabled={busy}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Generating..." : "Generate code"}
          </button>
        </div>
      )}

      {generated && (
        <div className="mt-4 rounded-xl border-2 border-blue-200 bg-blue-50 p-6 text-center">
          <div className="text-sm text-gray-600">Code for {generated.workplace}</div>
          <div className="my-3 font-mono text-5xl font-bold tracking-[0.3em] text-blue-700">{generated.code}</div>
          <div className="text-xs text-gray-600">Expires {fmt(generated.expiresAt)}</div>
          <button onClick={copy} className="mt-4 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50">
            Copy code
          </button>
          <p className="mt-3 text-xs text-red-600">
            Shown only once. If you lose it, generate a new one.
          </p>
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Active codes</h2>
      <div className="mt-2 divide-y rounded-xl bg-white shadow-sm">
        {active.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No active codes.</p>
        ) : (
          active.map((c) => (
            <div key={c._id} className="flex items-center justify-between gap-3 p-4 text-sm">
              <div>
                <div className="font-medium">{c.workplaceId?.name ?? "Unknown workplace"}</div>
                <div className="text-xs text-gray-500">Expires {fmt(c.expiresAt)}</div>
              </div>
              <button onClick={() => deactivate(c._id)} className="text-red-600 hover:underline">
                Deactivate
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}