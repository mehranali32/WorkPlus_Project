import test from "node:test";
import assert from "node:assert/strict";
import { computeSalary } from "../services/salary.service.js";

// October 2026: 31 days, Sundays are the 4th, 11th, 18th, 25th, so 27 working days (Mon-Sat)
const workplace = { timezone: "Asia/Karachi", workingDays: [1, 2, 3, 4, 5, 6], fullDayHours: 8, halfDayHours: 4, closeTime: "18:00" };
const user = { dailyRate: 1000, joiningDate: new Date("2026-01-01T00:00:00Z") };
const now = { date: "2026-11-15", weekday: 0, minutes: 600 };

const run = (o = {}) =>
  computeSalary({ user, workplace, month: "2026-10", attendance: [], leaves: [], overrides: [], now, ...o });

const worked = (date, hours, extra = {}) => ({
  date,
  status: "present",
  reviewStatus: "pending",
  checkInAt: new Date(`${date}T03:00:00Z`),
  checkOutAt: new Date(Date.parse(`${date}T03:00:00Z`) + hours * 3600000),
  ...extra,
});

const day = (res, date) => res.days.find((d) => d.date === date);

test("Sundays are not counted, so October has 27 working days", () => {
  const res = run();
  assert.equal(res.workingDaysInMonth, 27);
  assert.equal(day(res, "2026-10-04"), undefined);
});

test("a month with no attendance is all absent", () => {
  const res = run();
  assert.equal(res.earned, 0);
  assert.equal(res.deducted, 27000);
  assert.equal(day(res, "2026-10-01").status, "absent");
});

test("9 hours worked is a full day", () => {
  const d = day(run({ attendance: [worked("2026-10-01", 9)] }), "2026-10-01");
  assert.equal(d.fraction, 1);
  assert.equal(d.amount, 1000);
});

test("5 hours worked is a half day", () => {
  const d = day(run({ attendance: [worked("2026-10-02", 5)] }), "2026-10-02");
  assert.equal(d.status, "half_day");
  assert.equal(d.amount, 500);
});

test("3 hours worked earns nothing", () => {
  const d = day(run({ attendance: [worked("2026-10-03", 3)] }), "2026-10-03");
  assert.equal(d.fraction, 0);
});

test("boundaries: exactly 8 hours is full, exactly 4 hours is half", () => {
  const res = run({ attendance: [worked("2026-10-01", 8), worked("2026-10-02", 4)] });
  assert.equal(day(res, "2026-10-01").fraction, 1);
  assert.equal(day(res, "2026-10-02").fraction, 0.5);
});

test("attendance on a Sunday is ignored", () => {
  const res = run({ attendance: [worked("2026-10-04", 9)] });
  assert.equal(res.earned, 0);
});

test("a forgotten check-out on a past day is paid in full", () => {
  const d = day(run({ attendance: [worked("2026-10-01", 9, { checkOutAt: undefined })] }), "2026-10-01");
  assert.equal(d.fraction, 1);
  assert.match(d.note, /No check-out/);
});

test("a rejected attendance record is unpaid", () => {
  const d = day(run({ attendance: [worked("2026-10-01", 9, { status: "rejected", reviewStatus: "rejected" })] }), "2026-10-01");
  assert.equal(d.status, "rejected");
  assert.equal(d.amount, 0);
});

test("unpaid leave is not paid, paid leave is paid in full", () => {
  const unpaid = run({ leaves: [{ startDate: "2026-10-05", endDate: "2026-10-06", paid: false }] });
  assert.equal(day(unpaid, "2026-10-05").status, "leave_unpaid");
  assert.equal(day(unpaid, "2026-10-05").amount, 0);

  const paid = run({ leaves: [{ startDate: "2026-10-05", endDate: "2026-10-06", paid: true }] });
  assert.equal(day(paid, "2026-10-05").status, "leave_paid");
  assert.equal(day(paid, "2026-10-05").amount, 1000);
});

test("an admin adjustment beats absence and carries its reason", () => {
  const res = run({ overrides: [{ _id: "o1", date: "2026-10-07", payFraction: 1, reason: "Family emergency" }] });
  const d = day(res, "2026-10-07");
  assert.equal(d.status, "admin_adjusted");
  assert.equal(d.amount, 1000);
  assert.equal(d.overrideId, "o1");
  assert.equal(d.note, "Family emergency");
});

test("days before the joining date are not counted", () => {
  const res = run({ user: { ...user, joiningDate: new Date("2026-10-20T00:00:00Z") } });
  assert.equal(res.workingDaysInMonth, 11); // 20th to 31st minus Sunday the 25th
});

test("the current month: today and future days are pending, not absent", () => {
  const res = computeSalary({
    user,
    workplace,
    month: "2026-11",
    attendance: [],
    leaves: [],
    overrides: [],
    now: { date: "2026-11-10", weekday: 2, minutes: 600 },
  });
  assert.equal(res.deducted, 7000); // Nov 2-7 and Nov 9
  assert.equal(res.pendingDays, 18);
  assert.equal(res.projected, 18000);
  assert.equal(day(res, "2026-11-10").status, "pending");
  assert.equal(day(res, "2026-11-11").status, "upcoming");
});