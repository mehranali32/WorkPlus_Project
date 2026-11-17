import { LeaveRequest } from "../models/LeaveRequest.js";
import { Workplace } from "../models/Workplace.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getLocalTime } from "../utils/time.js";

const MAX_DAYS = 60;
const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;

const countDays = (start, end) =>
  Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;

const pagination = (query) => ({
  page: Math.max(parseInt(query.page) || 1, 1),
  limit: Math.min(Math.max(parseInt(query.limit) || 20, 1), 100),
});

export const createLeave = asyncHandler(async (req, res) => {
  const { type, startDate, endDate, reason } = req.body;

  // "Today" in the employee's workplace timezone (server clock)
  const workplace = req.user.workplaceId
    ? await Workplace.findOne({ _id: req.user.workplaceId, companyId: req.companyId })
    : null;
  const today = getLocalTime(workplace?.timezone || "Asia/Karachi").date;

  if (startDate < today) throw new AppError("You can't request leave for past dates", 400);

  const days = countDays(startDate, endDate);
  if (days > MAX_DAYS) throw new AppError(`Leave can't be longer than ${MAX_DAYS} days`, 400);

  const overlap = await LeaveRequest.exists({
    userId: req.user._id,
    status: { $in: ["pending", "approved"] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });
  if (overlap) throw new AppError("You already have a leave request for these dates", 409);

  const leave = await LeaveRequest.create({
    companyId: req.companyId,
    userId: req.user._id,
    type,
    startDate,
    endDate,
    days,
    reason,
  });

  res.status(201).json({ success: true, message: "Leave request sent", data: { leave } });
});

export const getMyLeaves = asyncHandler(async (req, res) => {
  const { page, limit } = pagination(req.query);
  const filter = { companyId: req.companyId, userId: req.user._id };
  if (["pending", "approved", "rejected", "cancelled"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [leaves, total] = await Promise.all([
    LeaveRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    LeaveRequest.countDocuments(filter),
  ]);

  res.json({ success: true, data: { leaves, page, limit, total, pages: Math.ceil(total / limit) } });
});

export const cancelLeave = asyncHandler(async (req, res) => {
  const leave = await LeaveRequest.findOne({
    _id: req.params.id,
    companyId: req.companyId,
    userId: req.user._id,
  });
  if (!leave) throw new AppError("Leave request not found", 404);
  if (leave.status !== "pending") {
    throw new AppError("Only pending requests can be cancelled", 400);
  }

  leave.status = "cancelled";
  await leave.save();
  res.json({ success: true, message: "Leave request cancelled", data: { leave } });
});

// Admin: all requests in the company
export const listLeaves = asyncHandler(async (req, res) => {
  const { page, limit } = pagination(req.query);
  const { status, userId, from, to } = req.query;

  const filter = { companyId: req.companyId };
  if (["pending", "approved", "rejected", "cancelled"].includes(status)) filter.status = status;
  if (userId) filter.userId = String(userId);
  // Requests that touch the given date range
  if (DATE_RX.test(String(from))) filter.endDate = { $gte: String(from) };
  if (DATE_RX.test(String(to))) filter.startDate = { $lte: String(to) };

  const [leaves, total] = await Promise.all([
    LeaveRequest.find(filter)
      .populate("userId", "fullName employeeId department position")
      .sort({ status: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    LeaveRequest.countDocuments(filter),
  ]);

  res.json({ success: true, data: { leaves, page, limit, total, pages: Math.ceil(total / limit) } });
});

export const reviewLeave = asyncHandler(async (req, res) => {
  const { decision, note } = req.body;

  // Atomic: only a request that is still pending can be reviewed
  const leave = await LeaveRequest.findOneAndUpdate(
    { _id: req.params.id, companyId: req.companyId, status: "pending" },
    { status: decision, reviewedBy: req.user._id, reviewedAt: new Date(), reviewNote: note },
    { new: true }
  );

  if (!leave) {
    const exists = await LeaveRequest.exists({ _id: req.params.id, companyId: req.companyId });
    throw new AppError(
      exists ? "This request was already reviewed or cancelled" : "Leave request not found",
      exists ? 409 : 404
    );
  }

  res.json({ success: true, message: `Leave ${decision}`, data: { leave } });
});