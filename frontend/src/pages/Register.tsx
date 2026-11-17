import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";

const input =
  "w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500";

export default function Register() {
  const [form, setForm] = useState({ companyName: "", companyCode: "", fullName: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authService.registerCompany({
        ...form,
        companyCode: form.companyCode.toUpperCase(),
      });
      setDone(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="text-2xl font-bold text-blue-700">Check your email</h1>
          <p className="mt-3 text-sm text-gray-600">
            We sent a link to <b>{form.email}</b>. Open it to verify your address and create your
            password. The link expires in 48 hours.
          </p>
          <Link to="/login" className="mt-6 inline-block text-sm text-blue-600 hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-center text-3xl font-bold text-blue-700">WorkPluse</h1>
        <p className="mb-6 mt-1 text-center text-sm text-gray-500">Register your company</p>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Company name</label>
            <input className={input} value={form.companyName} onChange={set("companyName")} required minLength={2} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Company code</label>
            <input
              className={`${input} uppercase`}
              value={form.companyCode}
              onChange={set("companyCode")}
              required
              pattern="[A-Za-z0-9]{2,10}"
              title="2-10 letters or numbers, no spaces"
              placeholder="ACME"
            />
            <p className="mt-1 text-xs text-gray-500">Short ID used in employee IDs (ACME-0001).</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Your full name</label>
            <input className={input} value={form.fullName} onChange={set("fullName")} required minLength={2} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Your email</label>
            <input className={input} type="email" value={form.email} onChange={set("email")} required />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Register"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already registered?{" "}
          <Link to="/login" className="text-blue-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}