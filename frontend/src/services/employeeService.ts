import { api } from "./api";
import type { Employee, EmployeeStatus } from "../types";

export interface EmployeeList {
  employees: Employee[];
  page: number;
  pages: number;
  total: number;
}

export const employeeService = {
  list: async (params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<EmployeeList> => {
    const res = await api.get("/employees", { params });
    return res.data.data;
  },

  // Sends the invitation email. emailSent=false means the employee exists but the email failed.
  invite: async (
    payload: Record<string, unknown>,
  ): Promise<{ message: string; emailSent: boolean }> => {
    const res = await api.post("/employees/invite", payload);
    return { message: res.data.message, emailSent: res.data.data.emailSent };
  },

  update: async (
    id: string,
    payload: Record<string, unknown>,
  ): Promise<void> => {
    await api.put(`/employees/${id}`, payload);
  },

  resendInvite: async (
    id: string,
  ): Promise<{ message: string; emailSent: boolean }> => {
    const res = await api.post(`/employees/${id}/resend-invite`);
    return { message: res.data.message, emailSent: res.data.data.emailSent };
  },

  setStatus: async (
    id: string,
    status: Exclude<EmployeeStatus, "invited">,
  ): Promise<void> => {
    await api.patch(`/employees/${id}/status`, { status });
  },
  remove: async (id: string): Promise<void> => {
    await api.delete(`/employees/${id}`);
  },
};
