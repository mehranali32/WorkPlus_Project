import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import StatCard from "../../components/StatCard";
import { useAuth } from "../../context/AuthContext";
import { adminService } from "../../services/adminService";
import type { RecentCheckIn } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import type { DashboardStats , TrendData  } from "../../types";
import { AttendanceChart, PayrollChart } from "../../components/Charts";



const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const heading = "mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function AdminDashboard() {
  const { user, company } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<RecentCheckIn[]>([]);
  const [trend, setTrend] = useState<TrendData | null>(null);

  useEffect(() => {
    adminService
      .stats()
      .then((d) => {
        setStats(d.stats);
        setRecent(d.recent);
        adminService.trend().then(setTrend).catch(() => setTrend(null));
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, {user?.fullName}</h1>
      <p className="mt-1 text-slate-600">{company?.name}</p>

      {!stats ? (
        <p className="mt-6 text-slate-500">Loading...</p>
      ) : (
        <>
          <h2 className={heading}>Today</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-5">
            <StatCard label="Present" value={stats.present} color="text-green-700" to="/admin/attendance" />
            <StatCard label="Late" value={stats.late} color="text-yellow-700" to="/admin/attendance" />
            <StatCard label="Not checked in yet" value={stats.notCheckedIn} color="text-red-600" />
            <StatCard label="On leave" value={stats.onLeave} />
            <StatCard label="Rejected" value={stats.rejected} color="text-red-600" to="/admin/attendance" />
          </div>

          <h2 className={heading}>Needs your attention</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Pending leave requests" value={stats.pendingLeaves} color="text-yellow-700" to="/admin/leaves" />
            <StatCard label="Attendance not reviewed" value={stats.unreviewed} to="/admin/attendance" />
            <StatCard label="Invited, not joined" value={stats.invited} to="/admin/employees" />
            <StatCard label="Employees without a workplace" value={stats.noWorkplace} color="text-red-600" to="/admin/employees" />
            {stats.companiesAwaiting !== undefined && (
  <StatCard label="Companies waiting for approval" value={stats.companiesAwaiting} color="text-yellow-700" to="/admin/companies" />
)}
          </div>

          <h2 className={heading}>Company</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Active employees" value={stats.totalEmployees} to="/admin/employees" />
            <StatCard label="Workplaces" value={stats.totalWorkplaces} to="/admin/workplaces" />
          </div>

{trend && (
  <div className="mt-6 grid gap-4 lg:grid-cols-2">
    <div className="card p-5">
      <h2 className="mb-3 font-semibold">Attendance, last 14 days</h2>
      <AttendanceChart days={trend.days} />
    </div>
    <div className="card p-5">
      <h2 className="mb-3 font-semibold">Net payroll by month</h2>
      <PayrollChart items={trend.payroll} />
    </div>
  </div>
)}

          <h2 className={heading}>Recent check-ins</h2>
          <div className="card mt-2 divide-y divide-slate-100">
            {recent.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No check-ins yet.</p>
            ) : (
              recent.map((r) => (
                <div key={r._id} className="flex items-center justify-between gap-3 p-4 text-sm">
                  <div>
                    <div className="font-medium">{r.userId?.fullName ?? "Deleted user"}</div>
                    <div className="text-xs text-slate-500">{r.workplaceId?.name} · {r.date}</div>
                  </div>
                  <div className="text-right">
                    <div>{time(r.checkInAt)}</div>
                    <div className="text-xs capitalize text-slate-500">{r.status}</div>
                  </div>
                </div>
              ))
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            "Today" follows each workplace's own timezone. "Not checked in yet" counts employees on a working day with no record and no approved leave.
          </p>
        </>
      )}
    </div>
  );
}