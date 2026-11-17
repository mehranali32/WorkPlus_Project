import { Workplace } from "../models/Workplace.js";
import { AttendanceCode } from "../models/AttendanceCode.js";
import { Attendance } from "../models/Attendance.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { toMinutes } from "../utils/time.js";

// Checks the workplace rules make sense before saving:
// 1. Times must be in order: open <= late <= close
// 2. Half-day hours can't be more than full-day hours (salary rule)
const checkTimes = (wp) => {
  const open = toMinutes(wp.openTime);
  const late = toMinutes(wp.lateAfter);
  const close = toMinutes(wp.closeTime);
  if (!(open <= late && late <= close)) {
    throw new AppError("Times must follow: openTime <= lateAfter <= closeTime", 400);
  }
  if (wp.halfDayHours > wp.fullDayHours) {
    throw new AppError("halfDayHours can't be more than fullDayHours", 400);
  }
};

// Finds one workplace by the ID in the URL.
// It also filters by companyId, so an admin can never open another company's workplace.
const findWorkplace = async (req) => {
  const wp = await Workplace.findOne({ _id: req.params.id, companyId: req.companyId });
  if (!wp) throw new AppError("Workplace not found", 404);
  return wp;
};

// GET /api/workplaces
// Lists all workplaces of the admin's company, with the number of employees in each.
export const listWorkplaces = asyncHandler(async (req, res) => {
  const workplaces = await Workplace.find({ companyId: req.companyId }).sort({ name: 1 });
  const withCounts = await Promise.all(
    workplaces.map(async (wp) => ({
      ...wp.toJSON(),
      employeeCount: await User.countDocuments({ companyId: req.companyId, workplaceId: wp._id }),
    }))
  );
  res.json({ success: true, data: { workplaces: withCounts } });
});

// GET /api/workplaces/:id
// Returns one workplace.
export const getWorkplace = asyncHandler(async (req, res) => {
  const workplace = await findWorkplace(req);
  res.json({ success: true, data: { workplace } });
});

// POST /api/workplaces
// Creates a workplace. companyId comes from the logged-in admin, never from the request body.
export const createWorkplace = asyncHandler(async (req, res) => {
  const workplace = new Workplace({ ...req.body, companyId: req.companyId });
  checkTimes(workplace);
  await workplace.save();
  res.status(201).json({ success: true, message: "Workplace created", data: { workplace } });
});

// PUT /api/workplaces/:id
// Updates a workplace (location, radius, times, salary hours, status).
export const updateWorkplace = asyncHandler(async (req, res) => {
  const workplace = await findWorkplace(req);
  Object.assign(workplace, req.body);
  checkTimes(workplace); // re-check the rules with the new values
  await workplace.save();
  res.json({ success: true, message: "Workplace updated", data: { workplace } });
});

// DELETE /api/workplaces/:id
// Only allowed if nothing depends on it. Otherwise set status to "inactive" instead,
// so attendance and salary history stay correct.
export const deleteWorkplace = asyncHandler(async (req, res) => {
  const workplace = await findWorkplace(req);

  const [hasEmployees, hasAttendance] = await Promise.all([
    User.exists({ companyId: req.companyId, workplaceId: workplace._id }),
    Attendance.exists({ companyId: req.companyId, workplaceId: workplace._id }),
  ]);
  if (hasEmployees || hasAttendance) {
    throw new AppError(
      "This workplace has employees or attendance history. Set its status to inactive instead.",
      400
    );
  }

  // Remove its daily codes too, then the workplace itself.
  await AttendanceCode.deleteMany({ companyId: req.companyId, workplaceId: workplace._id });
  await workplace.deleteOne();
  res.json({ success: true, message: "Workplace deleted" });
});