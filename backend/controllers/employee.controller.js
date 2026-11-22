import { User } from "../models/User.js";
import { Company } from "../models/Company.js";
import { Workplace } from "../models/Workplace.js";
import { Attendance } from "../models/Attendance.js";
import { LeaveRequest } from "../models/LeaveRequest.js";
import { SalaryOverride } from "../models/SalaryOverride.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { generateInvite } from "../utils/invite.js";
import { sendInviteEmail } from "../services/email.service.js";
import { env } from "../config/env.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Every query includes companyId: req.companyId, which keeps companies apart.
const findEmployee = async (req) => {
  const emp = await User.findOne({
    _id: req.params.id,
    companyId: req.companyId,
    role: "employee",
  });
  if (!emp) throw new AppError("Employee not found", 404);
  return emp;
};

// A workplace must belong to the same company
const assertWorkplace = async (req, workplaceId) => {
  if (!workplaceId) return;
  const wp = await Workplace.findOne({
    _id: workplaceId,
    companyId: req.companyId,
    status: "active",
  });
  if (!wp) throw new AppError("Workplace not found", 404);
};

const sendInvite = async (employee, company, raw) => {
  const link = `${env.clientUrl}/accept-invite?token=${raw}`;
  if (env.nodeEnv === "development") console.log(`[DEV] Invite link: ${link}`);
  try {
    await sendInviteEmail({
      to: employee.email,
      fullName: employee.fullName,
      companyName: company.name,
      link,
    });
    return true;
  } catch (err) {
    console.error("Invite email failed:", err.message);
    return false;
  }
};

export const inviteEmployee = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.companyId);
  let { employeeId, ...rest } = req.body;

  await assertWorkplace(req, rest.workplaceId);

  if (employeeId) {
    // Block IDs that look like auto IDs, so they can't clash later
    if (new RegExp(`^${company.code}-\\d+$`).test(employeeId)) {
      throw new AppError(`IDs like ${company.code}-0001 are reserved for auto-generation`, 400);
    }
  } else {
    const updated = await Company.findByIdAndUpdate(
      req.companyId,
      { $inc: { employeeCounter: 1 } },
      { new: true }
    );
    employeeId = `${company.code}-${String(updated.employeeCounter).padStart(4, "0")}`;
  }

  const invite = generateInvite();
  const employee = await User.create({
    ...rest,
    employeeId,
    companyId: req.companyId,
    role: "employee",
    status: "invited",
    inviteTokenHash: invite.hash,
    inviteExpiresAt: invite.expiresAt,
  });

  const emailSent = await sendInvite(employee, company, invite.raw);
  res.status(201).json({
    success: true,
    message: emailSent
      ? "Invitation sent"
      : "Employee created, but the email could not be sent. Use Resend.",
    data: { employee, emailSent },
  });
});

export const resendInvite = asyncHandler(async (req, res) => {
  const employee = await findEmployee(req);
  if (employee.status !== "invited") {
    throw new AppError("This employee has already activated their account", 400);
  }

  const company = await Company.findById(req.companyId);
  const invite = generateInvite();
  employee.inviteTokenHash = invite.hash;
  employee.inviteExpiresAt = invite.expiresAt;
  await employee.save();

  const emailSent = await sendInvite(employee, company, invite.raw);
  res.json({
    success: true,
    message: emailSent ? "Invitation resent" : "Email could not be sent",
    data: { emailSent },
  });
});

export const listEmployees = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
  const { search, status, department } = req.query;

  const filter = { companyId: req.companyId, role: "employee" };
  if (["invited", "active", "inactive"].includes(status)) filter.status = status;
  if (department) filter.department = String(department);
  if (search) {
    const rx = new RegExp(escapeRegex(String(search)), "i");
    filter.$or = [{ fullName: rx }, { email: rx }, { employeeId: rx }];
  }

  const [employees, total] = await Promise.all([
    User.find(filter)
      .populate("workplaceId", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { employees, page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await findEmployee(req);
  res.json({ success: true, data: { employee } });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await findEmployee(req);

  // The invite went to the old address, so it can't change until activation
  if (employee.status === "invited" && req.body.email && req.body.email !== employee.email) {
    throw new AppError("Email can't be changed before the employee accepts the invitation", 400);
  }

  await assertWorkplace(req, req.body.workplaceId);

  Object.assign(employee, req.body);
  await employee.save();
  res.json({ success: true, message: "Employee updated", data: { employee } });
});

export const setEmployeeStatus = asyncHandler(async (req, res) => {
  const employee = await findEmployee(req);
  if (employee.status === "invited") {
    throw new AppError("This employee hasn't accepted the invitation yet", 400);
  }
  employee.status = req.body.status;
  await employee.save();
  res.json({ success: true, message: `Employee ${employee.status}`, data: { employee } });
});

export const resetEmployeePassword = asyncHandler(async (req, res) => {
  const employee = await findEmployee(req);
  if (employee.status === "invited") {
    throw new AppError("This employee hasn't accepted the invitation yet", 400);
  }
  employee.password = req.body.password;
  employee.mustChangePassword = true;
  employee.passwordChangedAt = new Date(); // signs out their old sessions
  await employee.save();
  res.json({ success: true, message: "Password reset. Employee must change it at next login." });
});

// Only employees with no history can be deleted. Everyone else is deactivated,
// so attendance and salary records stay correct.
export const deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await findEmployee(req);

  const [hasAttendance, hasLeaves, hasOverrides] = await Promise.all([
    Attendance.exists({ companyId: req.companyId, userId: employee._id }),
    LeaveRequest.exists({ companyId: req.companyId, userId: employee._id }),
    SalaryOverride.exists({ companyId: req.companyId, userId: employee._id }),
  ]);
  if (hasAttendance || hasLeaves || hasOverrides) {
    throw new AppError(
      "This employee has attendance, leave or salary history. Deactivate them instead.",
      400
    );
  }

  await employee.deleteOne();
  res.json({ success: true, message: "Employee deleted" });
});