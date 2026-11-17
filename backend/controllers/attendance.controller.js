import { LeaveRequest } from "../models/LeaveRequest.js";
import { Attendance } from "../models/Attendance.js";
import { AttendanceCode } from "../models/AttendanceCode.js";
import { Workplace } from "../models/Workplace.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { distanceMeters } from "../utils/geo.js";
import { getLocalTime, toMinutes } from "../utils/time.js";
import { hashCode, currentWindow, rotatingCode } from "../utils/code.js";

const MAX_ACCURACY_M = 200; // reject very imprecise GPS readings
const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RX = /^\d{4}-\d{2}$/;

const getMyWorkplace = async (req) => {
  const user = req.user;
  if (!user.emailVerified) throw new AppError("Verify your email before marking attendance", 403);
  if (!user.workplaceId) throw new AppError("No workplace assigned. Contact your admin.", 400);

  const workplace = await Workplace.findOne({
    _id: user.workplaceId,
    companyId: req.companyId,
    status: "active",
  });
  if (!workplace) throw new AppError("Your workplace is unavailable. Contact your admin.", 400);
  return workplace;
};

const assertInsideRadius = (workplace, { latitude, longitude, accuracy }) => {
  if (accuracy && accuracy > MAX_ACCURACY_M) {
    throw new AppError("Location is not accurate enough. Move to an open area and try again.", 400);
  }
  const distance = distanceMeters(workplace.latitude, workplace.longitude, latitude, longitude);
  if (distance > workplace.radiusMeters) {
    throw new AppError(
      `You are about ${Math.round(distance)} m away. Allowed radius is ${workplace.radiusMeters} m.`,
      403
    );
  }
  return distance;
};

export const checkIn = asyncHandler(async (req, res) => {
  const workplace = await getMyWorkplace(req);
  const { code, latitude, longitude, accuracy } = req.body;

  // 1. Time: the SERVER clock in the workplace timezone
  const now = new Date();
  const local = getLocalTime(workplace.timezone, now);

  if (!workplace.workingDays.includes(local.weekday)) {
    throw new AppError("Today is not a working day at your workplace", 400);
  }
  if (local.minutes < toMinutes(workplace.openTime)) {
    throw new AppError(`Attendance opens at ${workplace.openTime}`, 400);
  }
  if (local.minutes > toMinutes(workplace.closeTime)) {
    throw new AppError(`Attendance closed at ${workplace.closeTime}`, 400);
  }

  // 2. Duplicate
  if (await Attendance.exists({ userId: req.user._id, date: local.date })) {
    throw new AppError("You already marked attendance today", 409);
  }

  // 2b. Approved leave
  if (
    await LeaveRequest.exists({
      userId: req.user._id,
      status: "approved",
      startDate: { $lte: local.date },
      endDate: { $gte: local.date },
    })
  ) {
    throw new AppError("You are on approved leave today", 400);
  }

  // 3. Location (before the code, so far-away people can't guess codes)
  const distance = assertInsideRadius(workplace, { latitude, longitude, accuracy });

  // 4. Code: either the rotating screen code (this or the previous window)
  //    or a manual daily code from the admin
  const w = currentWindow();
  const rotatingOk = [w, w - 1].some((i) => rotatingCode(workplace._id, i) === code);
  const manualOk =
    !rotatingOk &&
    (await AttendanceCode.exists({
      companyId: req.companyId,
      workplaceId: workplace._id,
      codeHash: hashCode(workplace._id, code),
      active: true,
      validFrom: { $lte: now },
      expiresAt: { $gt: now },
    }));
  if (!rotatingOk && !manualOk) throw new AppError("Invalid or expired attendance code", 400);

  // 5. Save the record
  const arrival = local.minutes > toMinutes(workplace.lateAfter) ? "late" : "present";

  try {
    const attendance = await Attendance.create({
      companyId: req.companyId,
      userId: req.user._id,
      workplaceId: workplace._id,
      date: local.date,
      checkInAt: now,
      arrivalStatus: arrival,
      status: arrival,
      latitude,
      longitude,
      verification: { codeValid: true, distanceMeters: Math.round(distance), accuracy },
    });
    res.status(201).json({
      success: true,
      message: arrival === "late" ? "Attendance marked (late)" : "Attendance marked",
      data: { attendance },
    });
  } catch (err) {
    if (err.code === 11000) throw new AppError("You already marked attendance today", 409);
    throw err;
  }
});

export const checkOut = asyncHandler(async (req, res) => {
  const workplace = await getMyWorkplace(req);
  const local = getLocalTime(workplace.timezone);

  const attendance = await Attendance.findOne({ userId: req.user._id, date: local.date });
  if (!attendance) throw new AppError("You have not checked in today", 404);
  if (attendance.status === "rejected") throw new AppError("Today's attendance was rejected", 400);
  if (attendance.checkOutAt) throw new AppError("You already checked out today", 409);

  const distance = assertInsideRadius(workplace, req.body);
  attendance.checkOutAt = new Date();
  attendance.checkOutDistanceMeters = Math.round(distance);
  await attendance.save();

  res.json({ success: true, message: "Checked out", data: { attendance } });
});

export const getToday = asyncHandler(async (req, res) => {
  const workplace = await getMyWorkplace(req);
  const local = getLocalTime(workplace.timezone);
  const attendance = await Attendance.findOne({ userId: req.user._id, date: local.date });

  const isWorkingDay = workplace.workingDays.includes(local.weekday);
  const windowOpen =
    isWorkingDay &&
    local.minutes >= toMinutes(workplace.openTime) &&
    local.minutes <= toMinutes(workplace.closeTime);

  res.json({
    success: true,
    data: {
      date: local.date,
      isWorkingDay,
      windowOpen,
      workplace: {
        name: workplace.name,
        openTime: workplace.openTime,
        lateAfter: workplace.lateAfter,
        closeTime: workplace.closeTime,
        radiusMeters: workplace.radiusMeters,
      },
      attendance,
    },
  });
});

const pagination = (query) => {
  const page = Math.max(parseInt(query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit) || 20, 1), 100);
  return { page, limit };
};

export const getHistory = asyncHandler(async (req, res) => {
  const { page, limit } = pagination(req.query);
  const filter = { companyId: req.companyId, userId: req.user._id };

  const month = String(req.query.month || "");
  if (MONTH_RX.test(month)) filter.date = { $gte: `${month}-01`, $lte: `${month}-31` };

  const [records, total, summary] = await Promise.all([
    Attendance.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
    Attendance.countDocuments(filter),
    Attendance.aggregate([{ $match: filter }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  res.json({
    success: true,
    data: {
      records,
      summary: Object.fromEntries(summary.map((s) => [s._id, s.count])),
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// Admin: all attendance in the company (use ?userId= for one employee's dashboard)
export const getAll = asyncHandler(async (req, res) => {
  const { page, limit } = pagination(req.query);
  const { date, from, to, workplaceId, userId, status, reviewStatus } = req.query;

  const filter = { companyId: req.companyId };
  if (DATE_RX.test(String(date))) filter.date = String(date);
  else if (DATE_RX.test(String(from)) || DATE_RX.test(String(to))) {
    filter.date = {};
    if (DATE_RX.test(String(from))) filter.date.$gte = String(from);
    if (DATE_RX.test(String(to))) filter.date.$lte = String(to);
  }
  if (workplaceId) filter.workplaceId = String(workplaceId);
  if (userId) filter.userId = String(userId);
  if (["present", "late", "absent", "pending", "rejected"].includes(status)) filter.status = status;
  if (["pending", "approved", "rejected"].includes(reviewStatus)) filter.reviewStatus = reviewStatus;

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate("userId", "fullName employeeId department position")
      .populate("workplaceId", "name")
      .sort({ date: -1, checkInAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Attendance.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { records, page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const reviewAttendance = asyncHandler(async (req, res) => {
  const record = await Attendance.findOne({ _id: req.params.id, companyId: req.companyId });
  if (!record) throw new AppError("Attendance record not found", 404);

  const { decision, note } = req.body;
  record.reviewStatus = decision;
  record.reviewedBy = req.user._id;
  record.reviewedAt = new Date();
  record.reviewNote = note;
  // Rejecting overrides the status. Approving restores the original arrival status.
  record.status = decision === "rejected" ? "rejected" : record.arrivalStatus;
  await record.save();

  res.json({ success: true, message: `Attendance ${decision}`, data: { attendance: record } });
});