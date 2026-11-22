import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import AuthShell from "../components/AuthShell";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";

export default function Register() {
  const [form, setForm] = useState({ companyName: "", companyCode: "", fullName: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authService.registerCompany({ ...form, companyCode: form.companyCode.toUpperCase() });
      setDone(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const signIn = <Link to="/login" className="font-medium text-blue-600 hover:underline">Back to sign in</Link>;

  if (done) {
    return (
      <AuthShell title="Check your email" subtitle={<>We sent a link to <b className="text-slate-700">{form.email}</b>.</>} footer={signIn}>
        <div className="rounded-xl bg-green-50 p-4 text-center text-sm text-green-800">
          Open the link to verify your address and create your password. It expires in 48 hours. Check spam too.
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Register your company"
      subtitle="Create the account for your company admin."
      footer={<>Already registered? <Link to="/login" className="font-medium text-blue-600 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">Company name</label>
          <input className="field" value={form.companyName} onChange={set("companyName")} required minLength={2} />
        </div>
        <div>
          <label className="label">Company code</label>
          <input className="field uppercase" value={form.companyCode} onChange={set("companyCode")} required pattern="[A-Za-z0-9]{2,10}" title="2-10 letters or numbers, no spaces" placeholder="ACME" />
          <p className="mt-1 text-xs text-slate-500">Short ID used in employee IDs (ACME-0001).</p>
        </div>
        <div>
          <label className="label">Your full name</label>
          <input className="field" value={form.fullName} onChange={set("fullName")} required minLength={2} />
        </div>
        <div>
          <label className="label">Your email</label>
          <input className="field" type="email" value={form.email} onChange={set("email")} required />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Sending..." : "Register"}
        </button>
      </form>
    </AuthShell>
  );
}