// Shapes of the data the backend sends us.

// ---------- Auth ----------
export type Role = "admin" | "employee";

export interface User {
  _id: string;
  companyId: string;
  fullName: string;
  email: string;
  role: Role;
  phone?: string;
  employeeId?: string;
  department?: string;
  position?: string;
  profilePhoto?: string;
  isSuperadmin?: boolean;
  mustChangePassword?: boolean;
}

export interface Company {
  _id: string;
  name: string;
  code: string;
  currency?: string;
  paidLeavePerYear?: number;
}

export interface LoginPayload {
  identifier: string; // email or employee ID
  password: string;
  companyCode?: string; // needed only when logging in with an employee ID
}

// ---------- Employees ----------
export type EmployeeStatus = "invited" | "active" | "inactive";

export interface Employee {
  _id: string;
  fullName: string;
  email: string;
  emailVerified?: boolean;
  employeeId?: string;
  phone?: string;
  department?: string;
  position?: string;
  dailyRate?: number;
  status: EmployeeStatus;
  profilePhoto?: string;
  joiningDate?: string;
  createdAt?: string;
  // The list populates this with {_id, name}; other endpoints return just the id string
  workplaceId?: { _id: string; name: string } | string | null;
}

// ---------- Workplaces and daily codes ----------
export interface Workplace {
  _id: string;
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  timezone: string;
  openTime: string;
  lateAfter: string;
  closeTime: string;
  workingDays: number[];
  fullDayHours: number;
  halfDayHours: number;
  status: "active" | "inactive";
  employeeCount?: number;
}

export interface ActiveCode {
  _id: string;
  workplaceId: { _id: string; name: string } | null;
  expiresAt: string;
}

// ---------- Employee side: attendance, leaves, salary ----------
export interface WorkplaceInfo {
  name: string;
  openTime: string;
  lateAfter: string;
  closeTime: string;
  radiusMeters: number;
}

export interface AttendanceRecord {
  _id: string;
  date: string;
  checkInAt: string;
  checkOutAt?: string;
  status: "present" | "late" | "absent" | "pending" | "rejected";
  reviewStatus: "pending" | "approved" | "rejected";
  reviewNote?: string;
}

export interface TodayData {
  date: string;
  isWorkingDay: boolean;
  windowOpen: boolean;
  workplace: WorkplaceInfo;
  attendance: AttendanceRecord | null;
}

export interface LeaveRequest {
  _id: string;
  type: "sick" | "casual" | "annual" | "emergency" | "other";
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewNote?: string;
  paid?: boolean;
}

export interface SalaryDay {
  date: string;
  status: string;
  fraction: number | null;
  amount: number | null;
  note: string;
  overrideId?: string;
}

export interface Salary {
  month: string;
  dailyRate: number;
  workingDaysInMonth: number;
  earned: number;
  deducted: number;
  projected: number;
  days: SalaryDay[];
}

// ---------- Admin side ----------
export interface PersonRef {
  _id: string;
  fullName: string;
  employeeId?: string;
  department?: string;
  position?: string;
}

export interface AdminAttendance {
  _id: string;
  date: string;
  checkInAt: string;
  checkOutAt?: string;
  status: "present" | "late" | "absent" | "pending" | "rejected";
  reviewStatus: "pending" | "approved" | "rejected";
  reviewNote?: string;
  verification?: { distanceMeters?: number; accuracy?: number };
  userId: PersonRef | null;
  workplaceId: { _id: string; name: string } | null;
}

export interface AdminLeave {
  _id: string;
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewNote?: string;
  userId: PersonRef | null;
  paid?: boolean;
}

export interface SalaryEmployee {
  _id: string;
  fullName: string;
  employeeId?: string;
  department?: string;
  position?: string;
  dailyRate: number;
  status: string;
}

export interface SalarySummaryRow {
  employee: SalaryEmployee;
  issue: string | null; // e.g. "Daily rate is not set"
  salary: {
    earned: number;
    deducted: number;
    projected: number;
    pendingDays: number;
    workingDaysInMonth: number;
  } | null;
}

export interface DashboardStats {
  totalEmployees: number;
  invited: number;
  totalWorkplaces: number;
  noWorkplace: number;
  present: number;
  late: number;
  rejected: number;
  onLeave: number;
  notCheckedIn: number;
  pendingLeaves: number;
  unreviewed: number;
  companiesAwaiting?: number; // only sent to the superadmin
}

export interface PayrollRecord {
  _id: string;
  month: string;
  employeeName: string;
  employeeCode?: string;
  position?: string;
  department?: string;
  companyName?: string;
  dailyRate: number;
  workingDays: number;
  earnedDays: number;
  earned: number;
  deducted: number;
  bonus: number;
  deduction: number;
  adjustNote?: string;
  netPay: number;
  status: "closed" | "paid";
  paidAt?: string;
  days?: SalaryDay[];
}

export interface LeaveBalance {
  year: string;
  allowance: number;
  used: number;
  remaining: number;
}

export interface TrendData {
  days: { date: string; present: number; late: number; rejected: number }[];
  payroll: { month: string; net: number }[];
}
