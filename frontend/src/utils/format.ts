// Currency symbol shown before every amount. Set once when the company is loaded.
let currency = "";
export const setCurrency = (c?: string) => {
  currency = c ?? "";
};

export const money = (n: number) =>
  `${currency} ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`.trim();

export const salaryLabel: Record<string, string> = {
  full_day: "Full day",
  half_day: "Half day",
  absent: "Absent",
  leave_unpaid: "Leave (unpaid)",
  rejected: "Rejected",
  admin_adjusted: "Adjusted by admin",
  in_progress: "In progress",
  pending: "Today",
  upcoming: "Upcoming",
  leave_paid: "Paid leave",
};

export const fractionColor = (f: number | null) =>
  f === null
    ? "text-gray-500"
    : f === 1
      ? "text-green-700"
      : f === 0
        ? "text-red-600"
        : "text-yellow-700";
