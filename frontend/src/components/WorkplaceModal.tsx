import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import tzlookup from "tz-lookup";
import toast from "react-hot-toast";
import { workplaceService } from "../services/workplaceService";
import { getErrorMessage } from "../services/api";
import type { Workplace } from "../types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const input =
  "w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500";

interface Props {
  workplace?: Workplace; // present = edit mode, missing = create mode
  onClose: () => void;
  onSaved: () => void;
}

export default function WorkplaceModal({ workplace, onClose, onSaved }: Props) {
  const editing = Boolean(workplace);

  const [form, setForm] = useState({
    name: workplace?.name ?? "",
    address: workplace?.address ?? "",
    latitude: workplace ? String(workplace.latitude) : "",
    longitude: workplace ? String(workplace.longitude) : "",
    radiusMeters: String(workplace?.radiusMeters ?? 100),
    openTime: workplace?.openTime ?? "08:00",
    lateAfter: workplace?.lateAfter ?? "09:15",
    closeTime: workplace?.closeTime ?? "18:00",
    fullDayHours: String(workplace?.fullDayHours ?? 8),
    halfDayHours: String(workplace?.halfDayHours ?? 4),
    // Replaced automatically as soon as coordinates are known
    timezone: workplace?.timezone ?? "UTC",
  });
  const [days, setDays] = useState<number[]>(workplace?.workingDays ?? [1, 2, 3, 4, 5, 6]);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);

  // true = the admin picked a timezone by hand, so we stop overwriting it
  const [tzManual, setTzManual] = useState(false);

  // Text inputs
  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  // Fills the coordinates from the browser's GPS (admin should stand at the workplace)
  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error("Location is not supported by this browser");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setLocating(false);
      },
      () => {
        toast.error("Could not get your location. Allow location access or type the numbers.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  // New workplace: fill in the admin's current location when the form opens
  useEffect(() => {
    if (!editing) useMyLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Timezone follows the coordinates automatically (works offline)
  useEffect(() => {
    if (tzManual) return;
    const lat = Number(form.latitude);
    const lon = Number(form.longitude);
    if (form.latitude === "" || form.longitude === "" || Number.isNaN(lat) || Number.isNaN(lon)) return;
    try {
      const tz = tzlookup(lat, lon);
      setForm((f) => (f.timezone === tz ? f : { ...f, timezone: tz }));
    } catch {
      /* invalid coordinates: keep the current value */
    }
  }, [form.latitude, form.longitude, tzManual]);

  // Options for the timezone dropdown (the current value is always included)
  const timezones = useMemo(() => {
    const list =
      (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
    return list.includes(form.timezone) ? list : [form.timezone, ...list];
  }, [form.timezone]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (days.length === 0) return toast.error("Pick at least one working day");

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      radiusMeters: Math.round(Number(form.radiusMeters)),
      openTime: form.openTime,
      lateAfter: form.lateAfter,
      closeTime: form.closeTime,
      fullDayHours: Number(form.fullDayHours),
      halfDayHours: Number(form.halfDayHours),
      timezone: form.timezone.trim(),
      workingDays: days,
    };
    if (form.address.trim()) payload.address = form.address.trim();

    setSubmitting(true);
    try {
      if (editing && workplace) await workplaceService.update(workplace._id, payload);
      else await workplaceService.create(payload);
      toast.success(editing ? "Workplace updated" : "Workplace created");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold">{editing ? "Edit workplace" : "New workplace"}</h2>

        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Name *</label>
            <input className={input} value={form.name} onChange={set("name")} required minLength={2} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Address</label>
            <input className={input} value={form.address} onChange={set("address")} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Latitude *</label>
              <input className={input} type="number" step="any" min={-90} max={90} value={form.latitude} onChange={set("latitude")} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Longitude *</label>
              <input className={input} type="number" step="any" min={-180} max={180} value={form.longitude} onChange={set("longitude")} required />
            </div>
          </div>
          <button type="button" onClick={useMyLocation} disabled={locating} className="text-sm text-blue-600 hover:underline">
            {locating ? "Getting location..." : "Use my current location"}
          </button>

          <div>
            <label className="mb-1 block text-sm font-medium">Allowed radius (meters, 20 to 5000)</label>
            <input className={input} type="number" min={20} max={5000} value={form.radiusMeters} onChange={set("radiusMeters")} required />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Opens</label>
              <input className={input} type="time" value={form.openTime} onChange={set("openTime")} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Late after</label>
              <input className={input} type="time" value={form.lateAfter} onChange={set("lateAfter")} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Closes</label>
              <input className={input} type="time" value={form.closeTime} onChange={set("closeTime")} required />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Full day hours</label>
              <input className={input} type="number" min={1} max={24} step="any" value={form.fullDayHours} onChange={set("fullDayHours")} required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Half day hours</label>
              <input className={input} type="number" min={0.5} max={24} step="any" value={form.halfDayHours} onChange={set("halfDayHours")} required />
            </div>
          </div>
          <p className="-mt-1 text-xs text-gray-500">
            Worked full-day hours or more = full pay. Between half and full = half pay. Less = no pay.
          </p>

          <div>
            <label className="mb-1 block text-sm font-medium">Working days</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((label, d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${
                    days.includes(d) ? "border-blue-600 bg-blue-600 text-white" : "bg-white text-gray-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Timezone</label>
            <select
              className={input}
              value={form.timezone}
              onChange={(e) => {
                setTzManual(true);
                setForm({ ...form, timezone: e.target.value });
              }}
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              {tzManual ? (
                <>
                  Set by hand.{" "}
                  <button type="button" className="text-blue-600 hover:underline" onClick={() => setTzManual(false)}>
                    Detect from location again
                  </button>
                </>
              ) : (
                "Detected automatically from the location above."
              )}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}