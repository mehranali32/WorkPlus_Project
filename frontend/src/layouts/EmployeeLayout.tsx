import { NavLink, Outlet } from "react-router";
import { HiLogout } from "react-icons/hi";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle"

const links = [
  { to: "/employee", label: "Today", end: true },
  { to: "/employee/history", label: "History", end: false },
  { to: "/employee/leaves", label: "Leaves", end: false },
  { to: "/employee/salary", label: "Salary", end: false },
  { to: "/employee/payslips", label: "Payslips", end: false },
  { to: "/employee/profile", label: "Profile", end: false },
];

export default function EmployeeLayout() {
  const { user, company, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
      isActive ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-gray-100"
    }`;

  return (
    <div className="min-h-screen">
      {/* print:hidden = not shown when printing a payslip */}
      <header className="sticky top-0 z-20 border-b bg-white print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <div className="font-bold text-blue-700">WorkPluse</div>
            <div className="truncate text-xs text-gray-500">
              {user?.fullName} · {company?.name}
            </div>
          </div>
        
          <button onClick={logout} className="flex items-center gap-2 text-sm text-red-600" aria-label="Log out">
              <ThemeToggle />
            <HiLogout size={18} /> <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
        {/* Tabs scroll sideways on small screens */}
        <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-4 pb-2">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-4xl p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}