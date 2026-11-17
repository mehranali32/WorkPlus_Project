import { User } from "../models/User.js";
import { Workplace } from "../models/Workplace.js";
import { Attendance } from "../models/Attendance.js";
import { LeaveRequest } from "../models/LeaveRequest.js";
import { SalaryOverride } from "../models/SalaryOverride.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getLocalTime } from "../utils/time.js";
import { computeSalary, monthRange } from "../services/salary.service.js";

const DEFAULT_TZ = "Asia/Karachi";
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getMonth = (req) => {
  const month = req.query.month ? String(req.query.month) : getLocalTime(DEFAULT_TZ).date.slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new AppError("month must be YYYY-MM", 400);
  return month;
};

const groupByUser = (list) => {
  const map = new Map();
  for (const item of list) {
    const key = String(item.userId);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
};

// Loads everything for a set of employees in 3 queries (not 3 per employee)
export const loadMonthData = async (companyId, userIds, month) => {
  const { start, end } = monthRange(month);
  const [attendance, leaves, overrides] = await Promise.all([
    Attendance.find({ companyId, userId: { $in: userIds }, date: { $gte: start, $lte: end } }),
    LeaveRequest.find({
      companyId,
      userId: { $in: userIds },
      status: "approved",
      startDate: { $lte: end },
      endDate: { $gte: start },
    }),
    SalaryOverride.find({ companyId, userId: { $in: userIds }, date: { $gte: start, $lte: end } }),
  ]);
  return {
    attendance: groupByUser(attendance),
    leaves: groupByUser(leaves),
    overrides: groupByUser(overrides),
  };
};

export const salaryFor = (user, workplace, month, data) => {
  const id = String(user._id);
  return computeSalary({
    user,
    workplace,
    month,
    attendance: data.attendance.get(id) || [],
    leaves: data.leaves.get(id) || [],
    overrides: data.overrides.get(id) || [],
    now: getLocalTime(workplace.timezone),
  });
};

const employeeInfo = (u) => ({
  _id: u._id,
  fullName: u.fullName,
  employeeId: u.employeeId,
  department: u.department,
  position: u.position,
  dailyRate: u.dailyRate || 0,
  status: u.status,
});

const salaryOfEmployee = async (companyId, user, month) => {
  if (!user.workplaceId) throw new AppError("No workplace assigned to this employee", 400);
  const workplace = await Workplace.findOne({ _id: user.workplaceId, companyId });
  if (!workplace) throw new AppError("Workplace not found", 404);
  const data = await loadMonthData(companyId, [user._id], month);
  return salaryFor(user, workplace, month, data);
};

// Employee: own salary with the day-by-day list
export const getMySalary = asyncHandler(async (req, res) => {
  const month = getMonth(req);
  const salary = await salaryOfEmployee(req.companyId, req.user, month);
  res.json({ success: true, data: { employee: employeeInfo(req.user), salary } });
});

// Admin: one employee's salary with the day-by-day list
export const getEmployeeSalary = asyncHandler(async (req, res) => {
  const month = getMonth(req);
  const user = await User.findOne({ _id: req.params.id, companyId: req.companyId, role: "employee" });
  if (!user) throw new AppError("Employee not found", 404);
  const salary = await salaryOfEmployee(req.companyId, user, month);
  res.json({ success: true, data: { employee: employeeInfo(user), salary } });
});

// Admin: salary of every employee for the month
export const getSummary = asyncHandler(async (req, res) => {
  const month = getMonth(req);
  const [users, workplaces] = await Promise.all([
    User.find({ companyId: req.companyId, role: "employee", status: { $in: ["active", "inactive"] } }).sort({
      fullName: 1,
    }),
    Workplace.find({ companyId: req.companyId }),
  ]);
  const workplaceMap = new Map(workplaces.map((w) => [String(w._id), w]));
  const data = await loadMonthData(req.companyId, users.map((u) => u._id), month);

  const rows = users.map((user) => {
    const workplace = workplaceMap.get(String(user.workplaceId));
    if (!workplace) return { employee: employeeInfo(user), issue: "No workplace assigned", salary: null };
    const { days, ...salary } = salaryFor(user, workplace, month, data); // list view: no daily rows
    return {
      employee: employeeInfo(user),
      issue: user.dailyRate ? null : "Daily rate is not set",
      salary,
    };
  });

  const totals = rows.reduce(
    (t, r) => {
      if (r.salary) {
        t.earned += r.salary.earned;
        t.deducted += r.salary.deducted;
        t.projected += r.salary.projected;
      }
      return t;
    },
    { earned: 0, deducted: 0, projected: 0 }
  );
  for (const k of Object.keys(totals)) totals[k] = Math.round(totals[k] * 100) / 100;

  res.json({ success: true, data: { month, totals, employees: rows } });
});

// Admin: waive a cut (or set half pay) for one day, with a reason
export const setOverride = asyncHandler(async (req, res) => {
  const { userId, date, payFraction, reason } = req.body;
  const user = await User.findOne({ _id: userId, companyId: req.companyId, role: "employee" });
  if (!user) throw new AppError("Employee not found", 404);

  const override = await SalaryOverride.findOneAndUpdate(
    { companyId: req.companyId, userId, date },
    { payFraction, reason, createdBy: req.user._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, message: "Day pay adjusted", data: { override } });
});

export const removeOverride = asyncHandler(async (req, res) => {
  const override = await SalaryOverride.findOneAndDelete({ _id: req.params.id, companyId: req.companyId });
  if (!override) throw new AppError("Adjustment not found", 404);
  res.json({ success: true, message: "Adjustment removed, the day follows attendance again" });
});

// Admin: set the same daily rate for everyone with a position (e.g. all "Operator")
export const setRateByPosition = asyncHandler(async (req, res) => {
  const { position, dailyRate } = req.body;
  const result = await User.updateMany(
    { companyId: req.companyId, role: "employee", position: new RegExp(`^${escapeRegex(position)}$`, "i") },
    { dailyRate }
  );
  res.json({
    success: true,
    message: `Daily rate set to ${dailyRate} for ${result.matchedCount} employee(s)`,
    data: { matched: result.matchedCount },
  });
});