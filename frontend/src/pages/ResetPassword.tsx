import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import AuthShell from "../components/AuthShell";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return toast.error("Password needs 8+ characters with a letter and a number");
    }
    if (password !== confirm) return toast.error("Passwords do not match");

    setSubmitting(true);
    try {
      await authService.resetPassword(token, password);
      toast.success("Password updated. Please sign in.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthShell
        title="Link invalid"
        subtitle="This reset link is missing or broken."
        footer={<Link to="/forgot-password" className="font-medium text-blue-600 hover:underline">Request a new link</Link>}
      >
        <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">Reset links work once and expire after 1 hour.</div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="At least 8 characters, with a letter and a number.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">New password</label>
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
        </div>
        <div>
          <label className="label">Confirm password</label>
          <input className="field" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Saving..." : "Update password"}
        </button>
      </form>
    </AuthShell>
  );
}