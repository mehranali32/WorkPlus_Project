import { api } from "./api";

export interface CompanyRow {
  _id: string;
  name: string;
  code: string;
  status: "pending" | "awaiting_approval" | "active" | "suspended";
  createdAt: string;
  employees: number;
  admin: { fullName: string; email: string } | null;
}

export const superadminService = {
  list: async (status?: string): Promise<CompanyRow[]> =>
    (await api.get("/superadmin/companies", { params: { status } })).data.data
      .companies,
  setStatus: async (id: string, status: "active" | "suspended") => {
    await api.patch(`/superadmin/companies/${id}/status`, { status });
  },
};
