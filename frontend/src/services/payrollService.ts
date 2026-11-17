import { api } from "./api";
import type { PayrollRecord } from "../types";

export const payrollService = {
  list: async (month: string) => {
    const res = await api.get("/payroll", { params: { month } });
    return res.data.data as {
      records: PayrollRecord[];
      totals: {
        earned: number;
        bonus: number;
        deduction: number;
        netPay: number;
      };
    };
  },
  close: async (month: string) => {
    const res = await api.post("/payroll/close", { month });
    return {
      message: res.data.message as string,
      skipped: res.data.data.skipped as { name: string; reason: string }[],
    };
  },
  adjust: async (
    id: string,
    payload: { bonus: number; deduction: number; note?: string },
  ) => {
    await api.patch(`/payroll/${id}`, payload);
  },
  pay: async (id: string) => {
    await api.patch(`/payroll/${id}/pay`);
  },
  reopen: async (id: string) => {
    await api.delete(`/payroll/${id}`);
  },
  get: async (id: string): Promise<PayrollRecord> =>
    (await api.get(`/payroll/${id}`)).data.data.record,
  mine: async (): Promise<PayrollRecord[]> =>
    (await api.get("/payroll/my")).data.data.records,
  mineOne: async (id: string): Promise<PayrollRecord> =>
    (await api.get(`/payroll/my/${id}`)).data.data.record,
};
