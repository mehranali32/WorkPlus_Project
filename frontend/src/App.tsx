import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute, { homeFor, Spinner } from "./routes/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";
import EmployeeLayout from "./layouts/EmployeeLayout";

// Public pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AcceptInvite from "./pages/AcceptInvite";

// Profile page (shared by admins and employees)
import Profile from "./pages/Profile";


// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import Employees from "./pages/admin/Employees";
import EmployeeDetail from "./pages/admin/EmployeeDetail";
import Workplaces from "./pages/admin/Workplaces";
import DailyCode from "./pages/admin/DailyCode";
import DisplayCode from "./pages/admin/DisplayCode";
import Attendance from "./pages/admin/Attendance";
import LeaveRequests from "./pages/admin/LeaveRequests";
import AdminSalary from "./pages/admin/Salary"; // renamed: two pages are called Salary
import Companies from "./pages/admin/Companies";

// Employee pages
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import History from "./pages/employee/History";
import Leaves from "./pages/employee/Leaves";
import EmployeeSalary from "./pages/employee/Salary"; // renamed

// some pages are shared by both admins and employees, so we import them here too
import Payslip from "./pages/Payslip";
import Payroll from "./pages/admin/Payroll";
import Payslips from "./pages/employee/Payslips";

// "/" sends people to the right place:
// logged in -> their dashboard, not logged in -> login page.
function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? homeFor(user.role) : "/login"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/" element={<Home />} />

          {/* Public pages (anyone can open them) */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/accept-invite" element={<AcceptInvite />} />

          {/* Admin only */}
          <Route element={<ProtectedRoute role="admin" />}>
            {/* Full-screen code display: no sidebar, so it is outside AdminLayout */}
            <Route path="/admin/display/:workplaceId" element={<DisplayCode />} />

            {/* Every other admin page shares the sidebar layout */}
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/employees" element={<Employees />} />
              <Route path="/admin/employees/:id" element={<EmployeeDetail />} />
              <Route path="/admin/attendance" element={<Attendance />} />
              <Route path="/admin/leaves" element={<LeaveRequests />} />
              <Route path="/admin/salary" element={<AdminSalary />} />
              <Route path="/admin/workplaces" element={<Workplaces />} />
              <Route path="/admin/daily-code" element={<DailyCode />} />
              <Route path="/admin/profile" element={<Profile />} />
              <Route path="/admin/payroll" element={<Payroll />} />
<Route path="/admin/payslip/:id" element={<Payslip />} />
<Route path="/admin/companies" element={<Companies />} />
            </Route>
          </Route>

          {/* Employee only */}
          <Route element={<ProtectedRoute role="employee" />}>
            <Route element={<EmployeeLayout />}>
              <Route path="/employee" element={<EmployeeDashboard />} />
              <Route path="/employee/history" element={<History />} />
              <Route path="/employee/leaves" element={<Leaves />} />
              <Route path="/employee/salary" element={<EmployeeSalary />} />
              <Route path="/employee/profile" element={<Profile />} />
              <Route path="/employee/payslips" element={<Payslips />} />
<Route path="/employee/payslip/:id" element={<Payslip />} />
            </Route>
          </Route>

          {/* Any unknown address goes back to "/" */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}