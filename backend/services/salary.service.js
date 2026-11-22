import { getLocalTime, toMinutes } from "../utils/time.js";

const pad = (n) => String(n).padStart(2, "0");
const round2 = (n) => Math.round(n * 100) / 100;

const weekdayOf = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

export const monthRange = (month) => {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${pad(days)}`, days };
};

/**
 * Salary for one employee for one month.
 * `now` = getLocalTime(workplace.timezone) so "today" follows the workplace clock.
 */
export const computeSalary = ({ user, workplace, month, attendance, leaves, overrides, now }) => {
  const range = monthRange(month);
  const rate = user.dailyRate || 0;
  const fullMin = workplace.fullDayHours * 60;
  const halfMin = workplace.halfDayHours * 60;
  const joinDate = getLocalTime(workplace.timezone, user.joiningDate || new Date(0)).date;

  const attByDate = new Map(attendance.map((a) => [a.date, a]));
  const overrideByDate = new Map(overrides.map((o) => [o.date, o]));
  // const onLeave = (date) => leaves.some((l) => l.startDate <= date && l.endDate >= date);
    const leaveOn = (date) => leaves.find((l) => l.startDate <= date && l.endDate >= date);

  const days = [];
  let earnedDays = 0;
  let pendingDays = 0;
  let pastWorkingDays = 0;
  const counts = {};

  for (let i = 1; i <= range.days; i++) {
    const date = `${month}-${pad(i)}`;
    if (date < joinDate) continue;
    if (!workplace.workingDays.includes(weekdayOf(date))) continue;

    let fraction = null; // null = not decided yet
    let status;
    let note = "";
    let overrideId;

    const override = overrideByDate.get(date);
    const leave = leaveOn(date);
    const att = attByDate.get(date);

    if (override) {
      fraction = override.payFraction;
      status = "admin_adjusted";
      note = override.reason;
      overrideId = override._id;
    } else if (date > now.date) {
      status = "upcoming";
    }  else if (leave) {
      if (leave.paid) {
        fraction = 1;
        status = "leave_paid";
        note = "Paid leave";
      } else {
        fraction = 0;
        status = "leave_unpaid";
        note = "Approved leave";
      }
    } else if (att) {
      if (att.status === "rejected" || att.reviewStatus === "rejected") {
        fraction = 0;
        status = "rejected";
        note = att.reviewNote || "Attendance rejected";
      } else if (!att.checkOutAt) {
        if (date === now.date) {
          status = "in_progress";
        } else {
          fraction = 1;
          status = "full_day";
          note = "No check-out recorded";
        }
      } else {
        const worked = (att.checkOutAt - att.checkInAt) / 60000;
        if (worked >= fullMin) {
          fraction = 1;
          status = "full_day";
        } else if (worked >= halfMin) {
          fraction = 0.5;
          status = "half_day";
          note = `Worked ${Math.floor(worked / 60)}h ${Math.round(worked % 60)}m`;
        } else {
          fraction = 0;
          status = "absent";
          note = "Worked less than the half-day minimum";
        }
      }
    } else if (date === now.date && now.minutes <= toMinutes(workplace.closeTime)) {
      status = "pending"; // the day is not over yet
    } else {
      fraction = 0;
      status = "absent";
    }

    counts[status] = (counts[status] || 0) + 1;
    if (fraction === null) {
      pendingDays += 1;
    } else {
      earnedDays += fraction;
      pastWorkingDays += 1;
    }

    days.push({
      date,
      status,
      fraction,
      amount: fraction === null ? null : round2(fraction * rate),
      note,
      overrideId,
    });
  }

  const deductedDays = pastWorkingDays - earnedDays;
  return {
    month,
    dailyRate: rate,
    workingDaysInMonth: days.length,
    earnedDays,
    earned: round2(earnedDays * rate), // salary so far
    deductedDays,
    deducted: round2(deductedDays * rate), // money cut so far
    pendingDays, // today (not finished) and future days
    projected: round2((earnedDays + pendingDays) * rate), // if no more days are lost
    counts,
    days,
  };
};