import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import AuthShell from "../components/AuthShell";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a link to choose a new one."
      footer={<Link to="/login" className="font-medium text-blue-600 hover:underline">Back to sign in</Link>}
    >
      {sent ? (
        <div className="rounded-xl bg-green-50 p-4 text-center text-sm text-green-800">
          If <b>{email}</b> is registered, a reset link is on its way. It expires in 1 hour. Check your spam
          folder too.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">Your email</label>
            <input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}