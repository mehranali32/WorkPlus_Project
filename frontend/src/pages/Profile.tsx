import { useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import toast from "react-hot-toast";
import { HiArrowLeft, HiCog } from "react-icons/hi";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { resizeToJpeg } from "../utils/photo";

// Browser errors (plain Error) show their own text; API errors use the server message
const errText = (err: unknown) => (err instanceof Error && !("response" in err) ? err.message : getErrorMessage(err));

type Tab = "profile" | "password" | "company";

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3.5">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 break-words text-sm font-semibold text-slate-900">{children || "—"}</div>
    </div>
  );
}

export default function Profile() {
  const { user, company, setSession } = useAuth();
  const [settings, setSettings] = useState(false);
  const [tab, setTab] = useState<Tab>("profile");

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [currency, setCurrency] = useState(company?.currency ?? "PKR");
  const [paidLeave, setPaidLeave] = useState(String(company?.paidLeavePerYear ?? 0));

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [changing, setChanging] = useState(false);

  if (!user || !company) return null;

  const isAdmin = user.role === "admin";

  const openSettings = () => {
    // Start from the saved values every time
    setFullName(user.fullName);
    setPhone(user.phone ?? "");
    setCurrency(company.currency ?? "PKR");
    setPaidLeave(String(company.paidLeavePerYear ?? 0));
    setTab("profile");
    setSettings(true);
  };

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

  const saveCompany = async (e: FormEvent) => {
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

  // ---------------- Settings screen ----------------
  if (settings) {
    const tabs: { id: Tab; label: string }[] = [
      { id: "profile", label: "Profile info" },
      { id: "password", label: "Password" },
      ...(isAdmin ? [{ id: "company" as Tab, label: "Company" }] : []),
    ];

    return (
      <div className="max-w-xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Settings</h1>
          <button onClick={() => setSettings(false)} className="btn-secondary">
            <HiArrowLeft size={16} /> Back to profile
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                tab === t.id ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "profile" && (
          <>
            <div className="card flex items-center gap-4 p-5">
              <Avatar name={user.fullName} src={user.profilePhoto} size={80} />
              <div>
                <label className="btn-primary cursor-pointer">
                  {photoBusy ? "Working..." : "Change photo"}
                  <input type="file" accept="image/*" className="hidden" onChange={onPick} disabled={photoBusy} />
                </label>
                {user.profilePhoto && (
                  <button onClick={removePhoto} disabled={photoBusy} className="link-btn ml-3 text-red-600">
                    Remove
                  </button>
                )}
                <p className="mt-2 text-xs text-slate-500">Cropped to a square and shrunk automatically.</p>
              </div>
            </div>

            <form onSubmit={saveProfile} className="card p-5">
              <label className="label">Full name</label>
              <input className="field" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
              <label className="label mt-3">Phone</label>
              <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
              <button type="submit" disabled={saving} className="btn-primary mt-4">
                {saving ? "Saving..." : "Save changes"}
              </button>
              <p className="mt-2 text-xs text-slate-500">Email, ID, position and rate can only be changed by your admin.</p>
            </form>
          </>
        )}

        {tab === "password" && (
          <form onSubmit={savePassword} className="card p-5">
            <h2 className="font-semibold">Change password</h2>
            <label className="label mt-3">Current password</label>
            <input className="field" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
            <label className="label mt-3">New password</label>
            <input className="field" type="password" value={next} onChange={(e) => setNext(e.target.value)} required autoComplete="new-password" />
            <p className="mt-1 text-xs text-slate-500">At least 8 characters, with a letter and a number.</p>
            <label className="label mt-3">Confirm new password</label>
            <input className="field" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
            <button type="submit" disabled={changing} className="btn-primary mt-4">
              {changing ? "Changing..." : "Change password"}
            </button>
          </form>
        )}

        {tab === "company" && isAdmin && (
          <form onSubmit={saveCompany} className="card p-5">
            <h2 className="font-semibold">Company settings</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Currency (PKR, Rs, AED, $)</label>
                <input className="field" value={currency} onChange={(e) => setCurrency(e.target.value)} maxLength={5} required />
              </div>
              <div>
                <label className="label">Paid leave days per year</label>
                <input className="field" type="number" min={0} max={365} value={paidLeave} onChange={(e) => setPaidLeave(e.target.value)} />
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-500">0 means all approved leave is unpaid. Leave is counted by its start date.</p>
            <button type="submit" className="btn-primary mt-4">Save company settings</button>
          </form>
        )}
      </div>
    );
  }

  // ---------------- Profile (view) screen ----------------
  return (
    <div className="max-w-2xl">
      <div className="card overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-blue-600 to-indigo-600" />
        <div className="px-5 pb-6">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-3">
            <div className="rounded-full ring-4 ring-white dark:ring-slate-900">
              <Avatar name={user.fullName} src={user.profilePhoto} size={96} />
            </div>
            <button onClick={openSettings} className="btn-secondary">
              <HiCog size={18} /> Settings
            </button>
          </div>

          <h1 className="mt-3 text-2xl font-bold">{user.fullName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span className="pill bg-blue-100 text-blue-700">{isAdmin ? "Admin" : "Employee"}</span>
            {user.position && <span>{user.position}</span>}
            <span>· {company.name}</span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <InfoItem label="Email">{user.email}</InfoItem>
            <InfoItem label="Phone">{user.phone}</InfoItem>
            {user.employeeId && <InfoItem label="Employee ID">{user.employeeId}</InfoItem>}
            <InfoItem label="Department">{user.department}</InfoItem>
            <InfoItem label="Position">{user.position}</InfoItem>
            <InfoItem label="Company">
              {company.name} <span className="font-mono text-xs font-normal text-slate-500">({company.code})</span>
            </InfoItem>
            {isAdmin && <InfoItem label="Currency">{company.currency}</InfoItem>}
            {isAdmin && <InfoItem label="Paid leave per year">{`${company.paidLeavePerYear ?? 0} day(s)`}</InfoItem>}
          </div>
        </div>
      </div>
    </div>
  );
}