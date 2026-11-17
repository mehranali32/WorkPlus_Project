import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import { authService } from "../services/authService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { homeFor, Spinner } from "../routes/ProtectedRoute";

type Info = Awaited<ReturnType<typeof authService.checkInvite>>;

export default function AcceptInvite() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const [info, setInfo] = useState<Info | null>(null);
  const [invalid, setInvalid] = useState(false);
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
      setSession(data.user, data.company);
      toast.success("Account activated");
      navigate(homeFor(data.user.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (invalid) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="text-xl font-bold text-red-600">Link invalid or expired</h1>
          <p className="mt-3 text-sm text-gray-600">
            Ask your admin to resend the invitation, or register again if you are a new company.
          </p>
          <Link to="/login" className="mt-6 inline-block text-sm text-blue-600 hover:underline">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }
  if (!info) return <Spinner />;

  const input =
    "w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500";

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-center text-2xl font-bold text-blue-700">Welcome, {info.fullName}</h1>
        <p className="mb-6 mt-1 text-center text-sm text-gray-500">
          {info.role === "admin" ? "Create your admin password for " : "Create your password to join "}
          <b>{info.companyName}</b>
        </p>

        <div className="mb-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          <div>Email: {info.email}</div>
          {info.employeeId && <div>Your employee ID: <b>{info.employeeId}</b></div>}
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Password</label>
            <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Confirm password</label>
            <input className={input} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? "Activating..." : "Activate account"}
          </button>
        </form>
      </div>
    </div>
  );
}