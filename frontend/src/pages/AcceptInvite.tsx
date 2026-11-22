import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import AuthShell from "../components/AuthShell";
import { authService } from "../services/authService";
import type { InviteInfo } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { homeFor, Spinner } from "../routes/ProtectedRoute";

export default function AcceptInvite() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setInvalid(true);
      return;
    }
    authService.checkInvite(token).then(setInfo).catch(() => setInvalid(true));
  }, [token]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return toast.error("Password needs 8+ characters with a letter and a number");
    }
    if (password !== confirm) return toast.error("Passwords do not match");

    setSubmitting(true);
    try {
      const data = await authService.acceptInvite(token, password);

      // A new company that must be approved first: verified, but not logged in
      if (data.awaitingApproval || !data.user || !data.company) {
        setAwaiting(true);
        return;
      }

      setSession(data.user, data.company);
      toast.success("Account activated");
      navigate(homeFor(data.user.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (awaiting) {
    return (
      <AuthShell
        title="Email verified"
        subtitle="Your company is waiting for approval. We will email you as soon as it is approved, then you can sign in."
        footer={<Link to="/login" className="font-medium text-blue-600 hover:underline">Go to sign in</Link>}
      >
        <div className="rounded-xl bg-green-50 p-4 text-center text-sm text-green-800">
          Your password is saved. Nothing else is needed from you.
        </div>
      </AuthShell>
    );
  }

  if (invalid) {
    return (
      <AuthShell
        title="Link invalid or expired"
        subtitle="Ask your admin to resend the invitation, or register again if you are a new company."
        footer={<Link to="/login" className="font-medium text-blue-600 hover:underline">Go to sign in</Link>}
      >
        <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">
          Invitation links work once and expire after 48 hours.
        </div>
      </AuthShell>
    );
  }

  if (!info) return <Spinner />;

  return (
    <AuthShell
      title={`Welcome, ${info.fullName}`}
      subtitle={
        <>
          {info.role === "admin" ? "Create your admin password for " : "Create your password to join "}
          <b className="text-slate-700">{info.companyName}</b>
        </>
      }
    >
      <div className="mb-5 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
        <div>Email: <b>{info.email}</b></div>
        {info.employeeId && <div className="mt-1">Your employee ID: <b>{info.employeeId}</b></div>}
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters, with a letter and a number.</p>
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm password</label>
          <input id="confirm" className="field" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Activating..." : "Activate account"}
        </button>
      </form>
    </AuthShell>
  );
}