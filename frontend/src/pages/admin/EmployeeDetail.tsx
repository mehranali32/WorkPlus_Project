import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import toast from "react-hot-toast";
import Avatar from "../../components/Avatar";
import PayAdjustModal from "../../components/PayAdjustModal";
import { adminService } from "../../services/adminService";
import { getErrorMessage } from "../../services/api";
import { currentMonth } from "../../utils/location";
import { fractionColor, money, salaryLabel } from "../../utils/format";
import type { AdminAttendance, AdminLeave, Employee, Salary, SalaryDay, SalaryEmployee } from "../../types";

const time = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

export default function EmployeeDetail() {
  const { id = "" } = useParams();
  const [month, setMonth] = useState(currentMonth());
  const [profile, setProfile] = useState<Employee | null>(null);
  const [info, setInfo] = useState<SalaryEmployee | null>(null);
  const [salary, setSalary] = useState<Salary | null>(null);
  const [problem, setProblem] = useState("");
  const [attendance, setAttendance] = useState<AdminAttendance[]>([]);
  const [leaves, setLeaves] = useState<AdminLeave[]>([]);
  const [adjust, setAdjust] = useState<SalaryDay | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Profile, recent attendance and leaves (once per employee)
  useEffect(() => {
    adminService.employee(id).then(setProfile).catch((err) => toast.error(getErrorMessage(err)));
    adminService.attendance({ userId: id }).then((d) => setAttendance(d.items)).catch(() => setAttendance([]));
    adminService.leaves({ userId: id }).then((d) => setLeaves(d.items)).catch(() => setLeaves([]));
  }, [id]);

  // Salary for the chosen month
  useEffect(() => {
    let cancelled = false;
    adminService
      .employeeSalary(id, month)
      .then((d) => {
        if (cancelled) return;
        setInfo(d.employee);
        setSalary(d.salary);
        setProblem("");
      })
      .catch((err) => {
        if (cancelled) return;
        setSalary(null);
        setProblem(getErrorMessage(err)); // e.g. no workplace assigned
      });
    return () => {
      cancelled = true;
    };
  }, [id, month, reloadKey]);

  const removeAdjustment = async (day: SalaryDay) => {
    if (!day.overrideId || !window.confirm("Remove this adjustment? The day will follow attendance again.")) return;
    try {
      await adminService.removeOverride(day.overrideId);
      toast.success("Adjustment removed");
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const name = profile?.fullName ?? info?.fullName ?? "Employee";

  return (
    <div className="space-y-6">
      {/* ---------- Header: photo beside name and details ---------- */}
      <div>
        <Link to="/admin/employees" className="text-sm text-blue-600 hover:underline">
          ← Back to employees
        </Link>
        <div className="mt-2 flex items-center gap-4">
          <Avatar name={name} src={profile?.profilePhoto} size={64} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold">{name}</h1>
            {profile && (
              <p className="text-sm text-gray-600">
                {profile.employeeId} · {profile.email}
                {profile.phone ? ` · ${profile.phone}` : ""}
                {profile.position ? ` · ${profile.position}` : ""}
                {profile.department ? ` · ${profile.department}` : ""}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ---------- Salary ---------- */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Salary</h2>
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="rounded-lg border border-gray-300 p-2 text-sm"
          />
        </div>

        {!salary ? (
          <p className="mt-3 rounded-xl bg-yellow-50 p-5 text-sm text-yellow-800">{problem || "Loading..."}</p>
        ) : (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">Earned so far</div>
                <div className="text-2xl font-bold text-green-700">{money(salary.earned)}</div>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">Deducted so far</div>
                <div className="text-2xl font-bold text-red-600">{money(salary.deducted)}</div>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">Expected by month end</div>
                <div className="text-2xl font-bold">{money(salary.projected)}</div>
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">Daily rate {money(salary.dailyRate)}</p>

            <div className="mt-3 overflow-x-auto rounded-xl bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {salary.days.map((d) => (
                    <tr key={d.date}>
                      <td className="whitespace-nowrap px-4 py-2.5">{d.date}</td>
                      <td className="px-4 py-2.5">
                        <span className={fractionColor(d.fraction)}>{salaryLabel[d.status] ?? d.status}</span>
                        {d.note && <div className="text-xs text-gray-500">{d.note}</div>}
                      </td>
                      <td className="px-4 py-2.5 text-right">{d.amount === null ? "—" : money(d.amount)}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        {d.status === "admin_adjusted" ? (
                          <button onClick={() => removeAdjustment(d)} className="text-red-600 hover:underline">
                            Remove adjustment
                          </button>
                        ) : d.status !== "upcoming" ? (
                          <button onClick={() => setAdjust(d)} className="text-blue-600 hover:underline">
                            Adjust pay
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* ---------- Attendance ---------- */}
      <section>
        <h2 className="text-lg font-semibold">Recent attendance</h2>
        <div className="mt-2 overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">In</th>
                <th className="px-4 py-3">Out</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                    No records.
                  </td>
                </tr>
              ) : (
                attendance.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-2.5">{r.date}</td>
                    <td className="px-4 py-2.5">{time(r.checkInAt)}</td>
                    <td className="px-4 py-2.5">{time(r.checkOutAt)}</td>
                    <td className="px-4 py-2.5 capitalize">
                      {r.status}
                      {r.reviewNote && <span className="text-xs text-gray-500"> · {r.reviewNote}</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- Leaves ---------- */}
      <section>
        <h2 className="text-lg font-semibold">Leave requests</h2>
        <div className="mt-2 divide-y rounded-xl bg-white shadow-sm">
          {leaves.length === 0 ? (
            <p className="p-5 text-sm text-gray-500">No leave requests.</p>
          ) : (
            leaves.map((l) => (
              <div key={l._id} className="p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-medium capitalize">
                    {l.type} · {l.startDate} to {l.endDate}
                  </span>
                  <span className="capitalize text-gray-600">{l.status}</span>
                </div>
                <p className="text-gray-600">{l.reason}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {adjust && (
        <PayAdjustModal
          userId={id}
          day={adjust}
          onClose={() => setAdjust(null)}
          onSaved={() => setReloadKey((k) => k + 1)}
        />
      )}
    </div>
  );
}