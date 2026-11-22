import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import toast from "react-hot-toast";
import { HiEye, HiEyeOff } from "react-icons/hi";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { homeFor, Spinner } from "../routes/ProtectedRoute";

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Spinner />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  // Company code is only needed when the person types an employee ID (no "@")
  const needsCompanyCode = identifier.trim() !== "" && !identifier.includes("@");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const u = await login({
        identifier: identifier.trim(),
        password,
        companyCode: needsCompanyCode ? companyCode.trim() : undefined,
      });
      toast.success(`Welcome, ${u.fullName}`);
      navigate(homeFor(u.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Enter your details to continue."
      footer={
        <>
          New company? <Link to="/register" className="font-medium text-blue-600 hover:underline">Register here</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="identifier" className="label">Email or Employee ID</label>
          <input id="identifier" className="field" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoComplete="username" placeholder="you@company.com or ACME-0001" />
        </div>

        {needsCompanyCode && (
          <div>
            <label htmlFor="companyCode" className="label">Company code</label>
            <input id="companyCode" className="field uppercase" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)} required placeholder="ACME" />
          </div>
        )}

        <div>
          <label htmlFor="password" className="label">Password</label>
          <div className="relative">
            <input id="password" className="field pr-11" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500" aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <HiEyeOff size={20} /> : <HiEye size={20} />}
            </button>
          </div>
        </div>

        <div className="text-right">
          <Link to="/forgot-password" className="text-sm font-medium text-blue-600 hover:underline">Forgot password?</Link>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthShell>
  );
}