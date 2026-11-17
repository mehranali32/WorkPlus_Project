import { api } from "./api";
import type { Salary } from "../types";

export const salaryService = {
  mine: async (month: string): Promise<Salary> =>
    (await api.get("/salary/me", { params: { month } })).data.data.salary,
};