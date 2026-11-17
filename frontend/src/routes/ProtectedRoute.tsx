import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types";

export const homeFor = (role: Role) => (role === "admin" ? "/admin" : "/employee");

export function Spinner() {
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}

// Guards a group of pages.
// Not logged in -> /login. Wrong role -> sent to their own dashboard.
export default function ProtectedRoute({ role }: { role: Role }) {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;

  return <Outlet />;
}