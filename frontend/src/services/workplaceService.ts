import { api } from "./api";
import type { ActiveCode, Workplace } from "../types";

export const workplaceService = {
  list: async (): Promise<Workplace[]> => {
    const res = await api.get("/workplaces");
    return res.data.data.workplaces;
  },
  create: async (payload: Record<string, unknown>): Promise<void> => {
    await api.post("/workplaces", payload);
  },
  update: async (
    id: string,
    payload: Record<string, unknown>,
  ): Promise<void> => {
    await api.put(`/workplaces/${id}`, payload);
  },
};

export const codeService = {
  // The plain code is returned only here, once. The server stores just its hash.
  generate: async (workplaceId: string, validForHours: number) => {
    const res = await api.post("/attendance-codes", {
      workplaceId,
      validForHours,
    });
    return res.data.data as {
      id: string;
      code: string;
      workplace: string;
      expiresAt: string;
    };
  },
  active: async (): Promise<ActiveCode[]> => {
    const res = await api.get("/attendance-codes/active");
    return res.data.data.codes;
  },
  deactivate: async (id: string): Promise<void> => {
    await api.delete(`/attendance-codes/${id}`);
  },
  live: async (workplaceId: string) => {
    const res = await api.get(`/attendance-codes/live/${workplaceId}`);
    return res.data.data as {
      code: string;
      secondsLeft: number;
      periodSeconds: number;
      workplace: string;
    };
  },
};
