import { useEffect, useState } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { adminService } from "../../services/adminService";
import type { RecentCheckIn } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import type { DashboardStats } from "../../types";

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function Card({ label, value, color = "text-gray-900", to }: { label: string; value: number; color?: string; to?: string }) {
  const body = (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <div className="mt-1 text-xs text-gray-500">{label}</div>
    </div>
  );
  return to ? <Link to={to} className="block hover:opacity-80">{body}</Link> : body;
}

export default function AdminDashboard() {
  const { user, company } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<RecentCheckIn[]>([]);

  useEffect(() => {
    adminService
      .stats()
      .then((d) => {
        setStats(d.stats);
        setRecent(d.recent);
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, {user?.fullName}</h1>
      <p className="mt-1 text-gray-600">{company?.name}</p>

      {!stats ? (
        <p className="mt-6 text-gray-500">Loading...</p>
      ) : (
        <>
          <h2 className="mt-6 text-sm font-semibold uppercase text-gray-500">Today</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-5">
            <Card label="Present" value={stats.present} color="text-green-700" to="/admin/attendance" />
            <Card label="Late" value={stats.late} color="text-yellow-700" to="/admin/attendance" />
            <Card label="Not checked in yet" value={stats.notCheckedIn} color="text-red-600" />
            <Card label="On leave" value={stats.onLeave} />
            <Card label="Rejected" value={stats.rejected} color="text-red-600" to="/admin/attendance" />
          </div>

          <h2 className="mt-6 text-sm font-semibold uppercase text-gray-500">Needs your attention</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card label="Pending leave requests" value={stats.pendingLeaves} color="text-yellow-700" to="/admin/leaves" />
            <Card label="Attendance not reviewed" value={stats.unreviewed} to="/admin/attendance" />
            <Card label="Invited, not joined" value={stats.invited} to="/admin/employees" />
            <Card label="Employees without a workplace" value={stats.noWorkplace} color="text-red-600" to="/admin/employees" />
          </div>

          <h2 className="mt-6 text-sm font-semibold uppercase text-gray-500">Company</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card label="Active employees" value={stats.totalEmployees} to="/admin/employees" />
            <Card label="Workplaces" value={stats.totalWorkplaces} to="/admin/workplaces" />
          </div>

          <h2 className="mt-6 text-sm font-semibold uppercase text-gray-500">Recent check-ins</h2>
          <div className="mt-2 divide-y rounded-xl bg-white shadow-sm">
            {recent.length === 0 ? (
              <p className="p-5 text-sm text-gray-500">No check-ins yet.</p>
            ) : (
              recent.map((r) => (
                <div key={r._id} className="flex items-center justify-between gap-3 p-4 text-sm">
                  <div>
                    <div className="font-medium">{r.userId?.fullName ?? "Deleted user"}</div>
                    <div className="text-xs text-gray-500">{r.workplaceId?.name} · {r.date}</div>
                  </div>
                  <div className="text-right">
                    <div>{time(r.checkInAt)}</div>
                    <div className="text-xs capitalize text-gray-500">{r.status}</div>
                  </div>
                </div>
              ))
            )}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            "Today" follows each workplace's own timezone. "Not checked in yet" counts employees on a working day with no record and no approved leave.
          </p>
        </>
      )}
    </div>
  );
}