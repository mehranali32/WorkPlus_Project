import { User } from "../models/User.js";
import { Workplace } from "../models/Workplace.js";
import { Attendance } from "../models/Attendance.js";
import { LeaveRequest } from "../models/LeaveRequest.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getLocalTime } from "../utils/time.js";

// GET /api/dashboard/stats
// "Today" is worked out per workplace, in that workplace's own timezone.
export const getStats = asyncHandler(async (req, res) => {
  const companyId = req.companyId;

  const [workplaces, employees, invited, pendingLeaves, unreviewed, recent] = await Promise.all([
    Workplace.find({ companyId, status: "active" }),
    User.find({ companyId, role: "employee", status: "active" }).select("_id workplaceId"),
    User.countDocuments({ companyId, role: "employee", status: "invited" }),
    LeaveRequest.countDocuments({ companyId, status: "pending" }),
    Attendance.countDocuments({ companyId, reviewStatus: "pending" }),
    Attendance.find({ companyId })
      .sort({ checkInAt: -1 })
      .limit(8)
      .populate("userId", "fullName employeeId")
      .populate("workplaceId", "name"),
  ]);

  const stats = {
    totalEmployees: employees.length,
    invited,
    totalWorkplaces: workplaces.length,
    noWorkplace: employees.filter((e) => !e.workplaceId).length,
    present: 0,
    late: 0,
    rejected: 0,
    onLeave: 0,
    notCheckedIn: 0,
    pendingLeaves,
    unreviewed,
  };

  for (const wp of workplaces) {
    const local = getLocalTime(wp.timezone);
    const ids = employees.filter((e) => String(e.workplaceId) === String(wp._id)).map((e) => e._id);
    if (ids.length === 0) continue;

    const [records, leaves] = await Promise.all([
      Attendance.find({ userId: { $in: ids }, date: local.date }).select("userId status"),
      LeaveRequest.find({
        userId: { $in: ids },
        status: "approved",
        startDate: { $lte: local.date },
        endDate: { $gte: local.date },
      }).select("userId"),
    ]);

    const checkedIn = new Set(records.map((r) => String(r.userId)));
    const leaveSet = new Set(leaves.map((l) => String(l.userId)));

    for (const r of records) {
      if (r.status === "late") stats.late += 1;
      else if (r.status === "rejected") stats.rejected += 1;
      else stats.present += 1;
    }
    for (const id of ids) {
      const key = String(id);
      if (checkedIn.has(key)) continue;
      if (leaveSet.has(key)) stats.onLeave += 1;
      else if (wp.workingDays.includes(local.weekday)) stats.notCheckedIn += 1;
    }
  }

  res.json({ success: true, data: { stats, recent } });
});