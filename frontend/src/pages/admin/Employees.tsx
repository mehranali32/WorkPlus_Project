import { useEffect, useState } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import { HiPlus, HiSearch } from "react-icons/hi";
import EmployeeModal from "../../components/EmployeeModal";
import { employeeService } from "../../services/employeeService";
import { workplaceService } from "../../services/workplaceService";
import { getErrorMessage } from "../../services/api";
import type { Employee, EmployeeStatus, Workplace } from "../../types";

const badge: Record<EmployeeStatus, string> = {
  active: "bg-green-100 text-green-800",
  invited: "bg-yellow-100 text-yellow-800",
  inactive: "bg-gray-200 text-gray-700",
};

type ModalState = { employee?: Employee } | null;

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  const [reloadKey, setReloadKey] = useState(0); // bump to reload the list

  // Wait until the admin stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Workplaces for the dropdown (loaded once)
  useEffect(() => {
    workplaceService.list().then(setWorkplaces).catch(() => setWorkplaces([]));
  }, []);

  // Load the employee list
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    employeeService
      .list({ search: debounced || undefined, status: status || undefined, page, limit: 10 })
      .then((data) => {
        if (cancelled) return;
        setEmployees(data.employees);
        setPages(data.pages);
        setTotal(data.total);
      })
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, status, page, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const resend = async (emp: Employee) => {
    try {
      const r = await employeeService.resendInvite(emp._id);
      if (r.emailSent) toast.success(r.message);
      else toast(r.message, { icon: "⚠️" });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleStatus = async (emp: Employee) => {
    const next = emp.status === "active" ? "inactive" : "active";
    if (next === "inactive" && !window.confirm(`Deactivate ${emp.fullName}? They won't be able to log in.`)) return;
    try {
      await employeeService.setStatus(emp._id, next);
      toast.success(next === "active" ? "Employee activated" : "Employee deactivated");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // Only works for people with no history; the server explains if not allowed
  const remove = async (emp: Employee) => {
    if (!window.confirm(`Delete ${emp.fullName} permanently? This cannot be undone.`)) return;
    try {
      await employeeService.remove(emp._id);
      toast.success("Employee deleted");
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const workplaceName = (e: Employee) =>
    typeof e.workplaceId === "object" && e.workplaceId ? e.workplaceId.name : "—";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Employees</h1>
          <p className="text-sm text-gray-500">{total} total</p>
        </div>
        <button
          onClick={() => setModal({})}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <HiPlus size={18} /> Invite employee
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <HiSearch className="absolute left-3 top-3 text-gray-400" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or ID"
            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-300 p-2.5 text-sm"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="invited">Invited</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* The table scrolls sideways inside its box on small screens */}
      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Position</th>
              <th className="px-4 py-3">Workplace</th>
              <th className="px-4 py-3">Daily rate</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-gray-500">Loading...</td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                  No employees found. Click "Invite employee" to add one.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{emp.employeeId}</td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/employees/${emp._id}`} className="font-medium text-blue-700 hover:underline">
                      {emp.fullName}
                    </Link>
                    <div className="text-xs text-gray-500">{emp.email}</div>
                  </td>
                  <td className="px-4 py-3">{emp.position || "—"}</td>
                  <td className="px-4 py-3">{workplaceName(emp)}</td>
                  <td className="px-4 py-3">{emp.dailyRate || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[emp.status]}`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button onClick={() => setModal({ employee: emp })} className="mr-3 text-blue-600 hover:underline">
                      Edit
                    </button>
                    {emp.status === "invited" ? (
                      <button onClick={() => resend(emp)} className="text-blue-600 hover:underline">
                        Resend invite
                      </button>
                    ) : (
                      <button
                        onClick={() => toggleStatus(emp)}
                        className={emp.status === "active" ? "text-red-600 hover:underline" : "text-green-700 hover:underline"}
                      >
                        {emp.status === "active" ? "Deactivate" : "Activate"}
                      </button>
                    )}
                    {emp.status !== "active" && (
                      <button onClick={() => remove(emp)} className="ml-3 text-red-600 hover:underline">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-gray-600">Page {page} of {pages}</span>
          <button
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border bg-white px-3 py-1.5 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {modal && (
        <EmployeeModal
          employee={modal.employee}
          workplaces={workplaces}
          onClose={() => setModal(null)}
          onSaved={reload}
        />
      )}
    </div>
  );
}