import { Payroll } from "../models/Payroll.js";
import { User } from "../models/User.js";
import { Company } from "../models/Company.js";
import { Workplace } from "../models/Workplace.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getLocalTime } from "../utils/time.js";
import { loadMonthData, salaryFor } from "./salary.controller.js";

const round2 = (n) => Math.round(n * 100) / 100;
const MONTH_RX = /^\d{4}-(0[1-9]|1[0-2])$/;

const findRecord = async (req) => {
  const rec = await Payroll.findOne({ _id: req.params.id, companyId: req.companyId });
  if (!rec) throw new AppError("Payroll record not found", 404);
  return rec;
};

// POST /api/payroll/close  { month }
// Freezes the month for every employee who doesn't have a record yet.
export const closeMonth = asyncHandler(async (req, res) => {
  const { month } = req.body;
  const companyId = req.companyId;

  const [company, users, workplaces, existing] = await Promise.all([
    Company.findById(companyId),
    User.find({ companyId, role: "employee", status: { $in: ["active", "inactive"] } }),
    Workplace.find({ companyId }),
    Payroll.find({ companyId, month }).select("userId"),
  ]);

  const done = new Set(existing.map((r) => String(r.userId)));
  const todo = users.filter((u) => !done.has(String(u._id)));
  const wpMap = new Map(workplaces.map((w) => [String(w._id), w]));
  const data = await loadMonthData(companyId, todo.map((u) => u._id), month);

  const docs = [];
  const skipped = [];

  for (const user of todo) {
    const wp = wpMap.get(String(user.workplaceId));
    if (!wp) {
      skipped.push({ name: user.fullName, reason: "No workplace assigned" });
      continue;
    }
    if (!user.dailyRate) {
      skipped.push({ name: user.fullName, reason: "Daily rate is not set" });
      continue;
    }
    // The month must be over in this workplace's own timezone
    if (month >= getLocalTime(wp.timezone).date.slice(0, 7)) {
      skipped.push({ name: user.fullName, reason: "Month is not finished yet" });
      continue;
    }

    const s = salaryFor(user, wp, month, data);
    if (s.workingDaysInMonth === 0) {
      skipped.push({ name: user.fullName, reason: "Not employed in this month" });
      continue;
    }

    docs.push({
      companyId,
      userId: user._id,
      month,
      employeeName: user.fullName,
      employeeCode: user.employeeId,
      position: user.position,
      department: user.department,
      companyName: company.name,
      dailyRate: s.dailyRate,
      workingDays: s.workingDaysInMonth,
      earnedDays: s.earnedDays,
      earned: s.earned,
      deducted: s.deducted,
      netPay: s.earned,
      closedBy: req.user._id,
      days: s.days,
    });
  }

  if (docs.length) await Payroll.insertMany(docs);

  res.status(201).json({
    success: true,
    message: `${docs.length} payslip(s) created for ${month}`,
    data: { created: docs.length, alreadyClosed: done.size, skipped },
  });
});

// GET /api/payroll?month=YYYY-MM
export const listPayroll = asyncHandler(async (req, res) => {
  const month = String(req.query.month || "");
  if (!MONTH_RX.test(month)) throw new AppError("month must be YYYY-MM", 400);

  const records = await Payroll.find({ companyId: req.companyId, month })
    .select("-days")
    .sort({ employeeName: 1 });

  const totals = records.reduce(
    (t, r) => ({ earned: t.earned + r.earned, bonus: t.bonus + r.bonus, deduction: t.deduction + r.deduction, netPay: t.netPay + r.netPay }),
    { earned: 0, bonus: 0, deduction: 0, netPay: 0 }
  );
  for (const k of Object.keys(totals)) totals[k] = round2(totals[k]);

  res.json({ success: true, data: { month, records, totals } });
});

export const getPayslip = asyncHandler(async (req, res) => {
  const record = await findRecord(req);
  res.json({ success: true, data: { record } });
});

// PATCH /api/payroll/:id  { bonus, deduction, note }
export const adjustPayroll = asyncHandler(async (req, res) => {
  const record = await findRecord(req);
  if (record.status === "paid") throw new AppError("This payslip is already paid and locked", 400);

  const { bonus, deduction, note } = req.body;
  const net = round2(record.earned + bonus - deduction);
  if (net < 0) throw new AppError("Deductions can't be more than the pay", 400);

  record.bonus = bonus;
  record.deduction = deduction;
  record.adjustNote = note;
  record.netPay = net;
  await record.save();
  res.json({ success: true, message: "Payslip updated", data: { record } });
});

export const markPaid = asyncHandler(async (req, res) => {
  const record = await findRecord(req);
  if (record.status === "paid") throw new AppError("Already marked as paid", 400);
  record.status = "paid";
  record.paidAt = new Date();
  await record.save();
  res.json({ success: true, message: "Marked as paid", data: { record } });
});

// DELETE /api/payroll/:id  = reopen the month for this employee (unpaid only)
export const reopen = asyncHandler(async (req, res) => {
  const record = await findRecord(req);
  if (record.status === "paid") throw new AppError("A paid payslip can't be reopened", 400);
  await record.deleteOne();
  res.json({ success: true, message: "Payslip removed. You can close the month again to recalculate." });
});

// ----- Employee -----
export const myPayslips = asyncHandler(async (req, res) => {
  const records = await Payroll.find({ companyId: req.companyId, userId: req.user._id })
    .select("-days")
    .sort({ month: -1 });
  res.json({ success: true, data: { records } });
});

export const myPayslip = asyncHandler(async (req, res) => {
  const record = await Payroll.findOne({
    _id: req.params.id,
    companyId: req.companyId,
    userId: req.user._id,
  });
  if (!record) throw new AppError("Payslip not found", 404);
  res.json({ success: true, data: { record } });
});