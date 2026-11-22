import { api } from "./api";
import type {
  AdminAttendance,
  AdminLeave,
  DashboardStats,
  Employee,
  Salary,
  SalaryEmployee,
  SalarySummaryRow,
  LeaveBalance,
  TrendData,
} from "../types";

export interface Paged<T> {
  items: T[];
  page: number;
  pages: number;
  total: number;
}

export interface RecentCheckIn {
  _id: string;
  date: string;
  checkInAt: string;
  status: string;
  userId: { fullName: string; employeeId?: string } | null;
  workplaceId: { name: string } | null;
}

export const adminService = {
  // ----- Attendance -----
  attendance: async (params: {
    date?: string;
    reviewStatus?: string;
    userId?: string;
    page?: number;
  }): Promise<Paged<AdminAttendance>> => {
    const res = await api.get("/attendance/all", {
      params: { ...params, limit: 20 },
    });
    const d = res.data.data;
    return { items: d.records, page: d.page, pages: d.pages, total: d.total };
  },
  reviewAttendance: async (
    id: string,
    decision: "approved" | "rejected",
    note?: string,
  ) => {
    await api.patch(`/attendance/${id}/review`, {
      decision,
      ...(note ? { note } : {}),
    });
  },

  // ----- Leaves -----
  leaves: async (params: {
    status?: string;
    userId?: string;
    page?: number;
  }): Promise<Paged<AdminLeave>> => {
    const res = await api.get("/leaves", { params: { ...params, limit: 20 } });
    const d = res.data.data;
    return { items: d.leaves, page: d.page, pages: d.pages, total: d.total };
  },
  reviewLeave: async (
    id: string,
    decision: "approved" | "rejected",
    note?: string,
    paid?: boolean,
  ) => {
    await api.patch(`/leaves/${id}/review`, {
      decision,
      ...(note ? { note } : {}),
      ...(paid ? { paid } : {}),
    });
  },
  leaveBalance: async (userId: string, year: string): Promise<LeaveBalance> =>
    (await api.get(`/leaves/balance/${userId}`, { params: { year } })).data
      .data,
  trend: async (): Promise<TrendData> =>
    (await api.get("/dashboard/trend")).data.data,

  // ----- Employee -----
  employee: async (id: string): Promise<Employee> =>
    (await api.get(`/employees/${id}`)).data.data.employee,

  // ----- Salary -----
  salarySummary: async (month: string) => {
    const res = await api.get("/salary/summary", { params: { month } });
    return res.data.data as {
      month: string;
      totals: { earned: number; deducted: number; projected: number };
      employees: SalarySummaryRow[];
    };
  },
  employeeSalary: async (id: string, month: string) => {
    const res = await api.get(`/salary/employee/${id}`, { params: { month } });
    return res.data.data as { employee: SalaryEmployee; salary: Salary };
  },
  setOverride: async (payload: {
    userId: string;
    date: string;
    payFraction: 0 | 0.5 | 1;
    reason: string;
  }) => {
    await api.put("/salary/overrides", payload);
  },
  removeOverride: async (id: string) => {
    await api.delete(`/salary/overrides/${id}`);
  },
  setRates: async (position: string, dailyRate: number): Promise<string> =>
    (await api.patch("/salary/rates", { position, dailyRate })).data.message,

  // ----- Dashboard -----
  stats: async () => {
    const res = await api.get("/dashboard/stats");
    return res.data.data as { stats: DashboardStats; recent: RecentCheckIn[] };
  },
};
