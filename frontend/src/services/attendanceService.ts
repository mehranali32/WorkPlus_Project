import { api } from "./api";
import type { AttendanceRecord, TodayData } from "../types";
import type { Coords } from "../utils/location";

export const attendanceService = {
  today: async (): Promise<TodayData> => (await api.get("/attendance/today")).data.data,

  checkIn: async (code: string, pos: Coords): Promise<string> =>
    (await api.post("/attendance/check-in", { code, ...pos })).data.message,

  checkOut: async (pos: Coords): Promise<string> =>
    (await api.post("/attendance/check-out", pos)).data.message,

  history: async (month: string, page = 1) => {
    const res = await api.get("/attendance/history", { params: { month, page, limit: 31 } });
    return res.data.data as {
      records: AttendanceRecord[];
      summary: Record<string, number>;
      page: number;
      pages: number;
      total: number;
    };
  },
};