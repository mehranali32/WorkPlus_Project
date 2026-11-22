import { api } from "./api";
import type { LeaveRequest, LeaveBalance } from "../types";

export const leaveService = {
  create: async (payload: {
    type: string;
    startDate: string;
    endDate: string;
    reason: string;
  }) => {
    await api.post("/leaves", payload);
  },
  mine: async (): Promise<LeaveRequest[]> =>
    (await api.get("/leaves/my", { params: { limit: 50 } })).data.data.leaves,
  cancel: async (id: string) => {
    await api.patch(`/leaves/${id}/cancel`);
  },
  balance: async (): Promise<LeaveBalance> =>
    (await api.get("/leaves/balance")).data.data,
};
