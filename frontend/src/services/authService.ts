import { api } from "./api";
import type { Company, LoginPayload, User } from "../types";

// What the backend returns after login / accepting an invite
export interface AuthData {
  user: User;
  company: Company;
}

// What the accept-invite page shows before the person sets a password
export interface InviteInfo {
  fullName: string;
  email: string;
  employeeId?: string;
  companyName: string;
  role: "admin" | "employee";
}

export interface RegisterCompanyPayload {
  companyName: string;
  companyCode: string;
  fullName: string;
  email: string;
}

export const authService = {
  // Sign in with email or employee ID
  login: async (payload: LoginPayload): Promise<AuthData> => {
    const res = await api.post("/auth/login", payload);
    return res.data.data;
  },

  logout: async (): Promise<void> => {
    await api.post("/auth/logout");
  },

  // "Who am I?" Uses the login cookie.
  me: async (): Promise<AuthData> => {
    const res = await api.get("/auth/me");
    return res.data.data;
  },

  // A new company registers; the backend emails a verification link.
  registerCompany: async (payload: RegisterCompanyPayload): Promise<string> => {
    const res = await api.post("/auth/register-company", payload);
    return res.data.message;
  },

  // Checks the token from the email link is valid and returns the person's details.
  checkInvite: async (token: string): Promise<InviteInfo> => {
    const res = await api.get(`/auth/invite/${token}`);
    return res.data.data;
  },
  acceptInvite: async (
    token: string,
    password: string,
  ): Promise<Partial<AuthData> & { awaitingApproval?: boolean }> => {
    const res = await api.post("/auth/accept-invite", { token, password });
    return res.data.data;
  },
  setPhoto: async (photo: string): Promise<AuthData> =>
    (await api.put("/auth/photo", { photo })).data.data,
  removePhoto: async (): Promise<AuthData> =>
    (await api.delete("/auth/photo")).data.data,
  // updateCompany: async (currency: string): Promise<Company> =>
  //   (await api.patch("/auth/company", { currency })).data.data.company,

  // updated version of updateCompany to allow updating paidLeavePerYear as well
  updateCompany: async (payload: {
    currency?: string;
    paidLeavePerYear?: number;
  }): Promise<Company> =>
    (await api.patch("/auth/company", payload)).data.data.company,
  forgotPassword: async (email: string): Promise<string> => {
    const res = await api.post("/auth/forgot-password", { email });
    return res.data.message;
  },
  resetPassword: async (token: string, password: string): Promise<string> => {
    const res = await api.post("/auth/reset-password", { token, password });
    return res.data.message;
  },
  updateProfile: async (payload: {
    fullName?: string;
    phone?: string;
  }): Promise<AuthData> => {
    const res = await api.patch("/auth/profile", payload);
    return res.data.data;
  },
  changePassword: async (
    currentPassword: string,
    newPassword: string,
  ): Promise<void> => {
    await api.post("/auth/change-password", { currentPassword, newPassword });
  },
};
