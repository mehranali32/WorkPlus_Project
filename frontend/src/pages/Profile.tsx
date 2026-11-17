import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { resizeToJpeg } from "../utils/photo";

const input =
  "w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500";

const errText = (err: unknown) => (err instanceof Error && !("response" in err) ? err.message : getErrorMessage(err));

export default function Profile() {
  const { user, company, setSession } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [currency, setCurrencyValue] = useState(company?.currency ?? "PKR");

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [changing, setChanging] = useState(false);

  if (!user || !company) return null;

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await authService.updateProfile({ fullName: fullName.trim(), phone: phone.trim() });
      setSession(data.user, data.company);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setSaving(false);
    }
  };

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    try {
      const data = await authService.setPhoto(await resizeToJpeg(file));
      setSession(data.user, data.company);
      toast.success("Photo updated");
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    try {
      const data = await authService.removePhoto();
      setSession(data.user, data.company);
      toast.success("Photo removed");
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setPhotoBusy(false);
    }
  };

  const saveCurrency = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const c = await authService.updateCompany(currency.trim());
      setSession(user, c);
      toast.success("Currency updated");
    } catch (err) {
      toast.error(errText(err));
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
      return toast.error("Password needs 8+ characters with a letter and a number");
    }
    if (next !== confirm) return toast.error("Passwords do not match");
    setChanging(true);
    try {
      await authService.changePassword(current, next);
      toast.success("Password changed. Other devices were signed out.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      toast.error(errText(err));
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold">My profile</h1>

      <div className="flex items-center gap-4 rounded-xl bg-white p-5 shadow-sm">
        <Avatar name={user.fullName} src={user.profilePhoto} size={80} />
        <div>
          <label className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            {photoBusy ? "Working..." : "Change photo"}
            <input type="file" accept="image/*" className="hidden" onChange={onPick} disabled={photoBusy} />
          </label>
          {user.profilePhoto && (
            <button onClick={removePhoto} disabled={photoBusy} className="ml-3 text-sm text-red-600 hover:underline">
              Remove
            </button>
          )}
          <p className="mt-2 text-xs text-gray-500">The photo is cropped to a square and shrunk automatically.</p>
        </div>
      </div>

      <form onSubmit={saveProfile} className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-4 space-y-1 text-sm text-gray-600">
          <div>Email: <b>{user.email}</b></div>
          {user.employeeId && <div>Employee ID: <b>{user.employeeId}</b></div>}
          <div>Company: <b>{company.name}</b> ({company.code})</div>
          {user.position && <div>Position: <b>{user.position}</b></div>}
        </div>
        <label className="mb-1 block text-sm font-medium">Full name</label>
        <input className={input} value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
        <label className="mb-1 mt-3 block text-sm font-medium">Phone</label>
        <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
        <button type="submit" disabled={saving} className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
          {saving ? "Saving..." : "Save profile"}
        </button>
        <p className="mt-2 text-xs text-gray-500">Email, ID, position and rate can only be changed by your admin.</p>
      </form>

      {user.role === "admin" && (
        <form onSubmit={saveCurrency} className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Company currency</h2>
          <p className="text-xs text-gray-500">Shown before every salary amount, for example PKR, Rs, AED or $.</p>
          <div className="mt-3 flex gap-3">
            <input className={`${input} max-w-[8rem]`} value={currency} onChange={(e) => setCurrencyValue(e.target.value)} maxLength={5} required />
            <button type="submit" className="rounded-lg bg-gray-800 px-5 py-2.5 text-sm font-medium text-white">Save</button>
          </div>
        </form>
      )}

      <form onSubmit={savePassword} className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Change password</h2>
        <label className="mb-1 mt-3 block text-sm font-medium">Current password</label>
        <input className={input} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
        <label className="mb-1 mt-3 block text-sm font-medium">New password</label>
        <input className={input} type="password" value={next} onChange={(e) => setNext(e.target.value)} required autoComplete="new-password" />
        <label className="mb-1 mt-3 block text-sm font-medium">Confirm new password</label>
        <input className={input} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
        <button type="submit" disabled={changing} className="mt-4 rounded-lg bg-gray-800 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60">
          {changing ? "Changing..." : "Change password"}
        </button>
      </form>
    </div>
  );
}