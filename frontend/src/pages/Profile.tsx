import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { resizeToJpeg } from "../utils/photo";

// Browser errors (plain Error) show their own text; API errors use the server message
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

  const [paidLeave, setPaidLeave] = useState(String(company?.paidLeavePerYear ?? 0));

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

  // const saveCurrency = async (e: FormEvent) => {
  //   e.preventDefault();
  //   try {
  //     const c = await authService.updateCompany(currency.trim());
  //     setSession(user, c);
  //     toast.success("Currency updated");
  //   } catch (err) {
  //     toast.error(errText(err));
  //   }
  // };

    const saveCurrency = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const c = await authService.updateCompany({
        currency: currency.trim(),
        paidLeavePerYear: Math.max(0, Math.round(Number(paidLeave) || 0)),
      });
      setSession(user, c);
      toast.success("Company settings saved");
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
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">My profile</h1>

      <div className="card flex items-center gap-4 p-5">
        <Avatar name={user.fullName} src={user.profilePhoto} size={80} />
        <div>
          <label className="btn-primary cursor-pointer">
            {photoBusy ? "Working..." : "Change photo"}
            <input type="file" accept="image/*" className="hidden" onChange={onPick} disabled={photoBusy} />
          </label>
          {user.profilePhoto && (
            <button onClick={removePhoto} disabled={photoBusy} className="link-btn ml-3 text-red-600">Remove</button>
          )}
          <p className="mt-2 text-xs text-slate-500">Cropped to a square and shrunk automatically.</p>
        </div>
      </div>

      <form onSubmit={saveProfile} className="card p-5">
        <div className="mb-4 space-y-1 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-600">
          <div>Email: <b>{user.email}</b></div>
          {user.employeeId && <div>Employee ID: <b>{user.employeeId}</b></div>}
          <div>Company: <b>{company.name}</b> ({company.code})</div>
          {user.position && <div>Position: <b>{user.position}</b></div>}
        </div>
        <label className="label">Full name</label>
        <input className="field" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
        <label className="label mt-3">Phone</label>
        <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
        <button type="submit" disabled={saving} className="btn-primary mt-4">{saving ? "Saving..." : "Save profile"}</button>
        <p className="mt-2 text-xs text-slate-500">Email, ID, position and rate can only be changed by your admin.</p>
      </form>

      {user.role === "admin" && (
        <form onSubmit={saveCurrency} className="card p-5">
        {/* //   <h2 className="font-semibold">Company currency</h2>
        //   <p className="text-xs text-slate-500">Shown before every salary amount, for example PKR, Rs, AED or $.</p>
        //   <div className="mt-3 flex gap-3">
        //     <input className="field max-w-[8rem]" value={currency} onChange={(e) => setCurrencyValue(e.target.value)} maxLength={5} required />
        //     <button type="submit" className="btn-secondary">Save</button>
        //   </div> */}
                  <h2 className="font-semibold">Company settings</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Currency (PKR, Rs, AED, $)</label>
              <input className="field" value={currency} onChange={(e) => setCurrencyValue(e.target.value)} maxLength={5} required />
            </div>
            <div>
              <label className="label">Paid leave days per year</label>
              <input className="field" type="number" min={0} max={365} value={paidLeave} onChange={(e) => setPaidLeave(e.target.value)} />
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">0 means all approved leave is unpaid. Leave is counted by its start date.</p>
          <button type="submit" className="btn-secondary mt-3">Save</button>
          </form> 
      )}

      <form onSubmit={savePassword} className="card p-5">
        <h2 className="font-semibold">Change password</h2>
        <label className="label mt-3">Current password</label>
        <input className="field" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
        <label className="label mt-3">New password</label>
        <input className="field" type="password" value={next} onChange={(e) => setNext(e.target.value)} required autoComplete="new-password" />
        <label className="label mt-3">Confirm new password</label>
        <input className="field" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
        <button type="submit" disabled={changing} className="btn-primary mt-4">{changing ? "Changing..." : "Change password"}</button>
      </form>
    </div>
  );
}