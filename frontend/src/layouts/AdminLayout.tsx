import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import {
  HiCalendar,
  HiCash,
  HiClipboardCheck,
  HiDocumentText,
  HiHome,
  HiKey,
  HiLocationMarker,
  HiLogout,
  HiMenu,
  HiUser,
  HiUsers,
  HiX,
} from "react-icons/hi";
import { useAuth } from "../context/AuthContext";
 import ThemeToggle from "../components/ThemeToggle";

// Sidebar links. Add new admin pages here as we build them.
const links = [
  { to: "/admin", label: "Dashboard", icon: HiHome, end: true },
  { to: "/admin/employees", label: "Employees", icon: HiUsers, end: false },
  { to: "/admin/attendance", label: "Attendance", icon: HiClipboardCheck, end: false },
  { to: "/admin/leaves", label: "Leave requests", icon: HiCalendar, end: false },
  { to: "/admin/salary", label: "Salary", icon: HiCash, end: false },
  { to: "/admin/payroll", label: "Payroll", icon: HiDocumentText, end: false },
  { to: "/admin/workplaces", label: "Workplaces", icon: HiLocationMarker, end: false },
  { to: "/admin/daily-code", label: "Daily code", icon: HiKey, end: false },
  { to: "/admin/profile", label: "Profile", icon: HiUser, end: false },
];

export default function AdminLayout() {
  const { user, company, logout } = useAuth();
  const [open, setOpen] = useState(false); // mobile drawer

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
      isActive ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-gray-100"
    }`;

  return (
    <div className="min-h-screen">
      {/* Dark backdrop behind the drawer on phones */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* print:hidden = not shown when printing a payslip */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-white p-4 transition-transform print:hidden lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="text-xl font-bold text-blue-700">WorkPluse</div>
            <div className="truncate text-xs text-gray-500">{company?.name}</div>
          </div>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <HiX size={22} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass} onClick={() => setOpen(false)}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>

<div className="mb-2"><ThemeToggle /></div>
        <div className="border-t pt-3">
          <div className="truncate text-sm font-medium">{user?.fullName}</div>
          <div className="truncate text-xs text-gray-500">{user?.email}</div>
          <button
            onClick={logout}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <HiLogout size={18} /> Log out
          </button>
        </div>
      </aside>

      {/* print:pl-0 = no left gap when the sidebar is hidden for printing */}
      <div className="lg:pl-64 print:pl-0">
        {/* Top bar, phones only */}
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-white px-4 py-3 print:hidden lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <HiMenu size={24} />
          </button>
          <span className="font-bold text-blue-700">WorkPluse</span>
        </header>

        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}