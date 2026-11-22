import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";

let mongod, app, M, A, B;

const call = (token, method, url, body) => {
  const req = request(app)[method](url);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return body ? req.send(body) : req;
};

before(async () => {
  mongod = await MongoMemoryServer.create();
  // Set before the app loads. dotenv never overrides variables that already exist,
  // so a real backend/.env cannot leak into the tests.
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGO_URI: mongod.getUri(),
    JWT_SECRET: "test-secret-test-secret-test-secret",
    CLIENT_URL: "http://localhost:5173",
    SMTP_USER: "", SMTP_PASS: "", BREVO_API_KEY: "", SUPERADMIN_EMAIL: "", REQUIRE_APPROVAL: "false",
  });
  await mongoose.connect(process.env.MONGO_URI);

  app = (await import("../app.js")).default;
  const { signToken } = await import("../utils/token.js");
  const { Company } = await import("../models/Company.js");
  const { User } = await import("../models/User.js");
  const { Workplace } = await import("../models/Workplace.js");
  const { Attendance } = await import("../models/Attendance.js");
  const { LeaveRequest } = await import("../models/LeaveRequest.js");
  M = { Company, User, LeaveRequest, signToken };

  const make = async (code) => {
    const company = await Company.create({ name: `Company ${code}`, code, status: "active" });
    const base = { companyId: company._id, status: "active", emailVerified: true, passwordHash: "x" };
    const admin = await User.create({ ...base, fullName: `Admin ${code}`, email: `admin@${code}.test`, role: "admin" });
    const employee = await User.create({ ...base, fullName: `Emp ${code}`, email: `emp@${code}.test`, role: "employee", employeeId: `${code}-0001` });
    const workplace = await Workplace.create({ companyId: company._id, name: "HQ", latitude: 1, longitude: 1 });
    const attendance = await Attendance.create({
      companyId: company._id, userId: employee._id, workplaceId: workplace._id,
      date: "2026-10-01", checkInAt: new Date(), arrivalStatus: "present", status: "present",
    });
    const leave = await LeaveRequest.create({
      companyId: company._id, userId: employee._id, startDate: "2030-01-10", endDate: "2030-01-11", days: 2, reason: "holiday trip",
    });
    return { company, admin, employee, workplace, attendance, leave, adminToken: signToken(admin), empToken: signToken(employee) };
  };

  A = await make("AAA");
  B = await make("BBB");
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test("company B only sees its own employees", async () => {
  const res = await call(B.adminToken, "get", "/api/employees");
  const emails = res.body.data.employees.map((e) => e.email);
  assert.deepEqual(emails, ["emp@BBB.test".toLowerCase()]);
});

test("company B cannot read, edit or delete company A's employee", async () => {
  const id = A.employee._id;
  assert.equal((await call(B.adminToken, "get", `/api/employees/${id}`)).status, 404);
  assert.equal((await call(B.adminToken, "put", `/api/employees/${id}`, { fullName: "Hacked" })).status, 404);
  assert.equal((await call(B.adminToken, "delete", `/api/employees/${id}`)).status, 404);
  assert.equal((await M.User.findById(id)).fullName, "Emp AAA");
});

test("company B cannot review company A's attendance, and sees only its own list", async () => {
  const res = await call(B.adminToken, "patch", `/api/attendance/${A.attendance._id}/review`, { decision: "rejected" });
  assert.equal(res.status, 404);
  const list = await call(B.adminToken, "get", "/api/attendance/all");
  assert.equal(list.body.data.total, 1);
});

test("company B cannot review company A's leave", async () => {
  const res = await call(B.adminToken, "patch", `/api/leaves/${A.leave._id}/review`, { decision: "approved" });
  assert.equal(res.status, 404);
  assert.equal((await M.LeaveRequest.findById(A.leave._id)).status, "pending");
});

test("company B cannot touch company A's workplace, codes or salary", async () => {
  assert.equal((await call(B.adminToken, "get", `/api/workplaces/${A.workplace._id}`)).status, 404);
  assert.equal((await call(B.adminToken, "post", "/api/attendance-codes", { workplaceId: String(A.workplace._id) })).status, 404);
  assert.equal((await call(B.adminToken, "get", `/api/salary/employee/${A.employee._id}?month=2026-10`)).status, 404);
  const override = { userId: String(A.employee._id), date: "2026-10-02", payFraction: 1, reason: "abc" };
  assert.equal((await call(B.adminToken, "put", "/api/salary/overrides", override)).status, 404);
});

test("employees cannot use admin routes, and anonymous users get 401", async () => {
  assert.equal((await call(A.empToken, "get", "/api/employees")).status, 403);
  assert.equal((await call(A.empToken, "get", "/api/payroll?month=2026-10")).status, 403);
  assert.equal((await call(A.empToken, "get", "/api/superadmin/companies")).status, 403);
  assert.equal((await call(null, "get", "/api/employees")).status, 401);
});

test("a normal admin is not a superadmin", async () => {
  assert.equal((await call(A.adminToken, "get", "/api/superadmin/companies")).status, 403);
});

test("deactivated users, suspended companies and old sessions are locked out", async () => {
  const C = await M.Company.create({ name: "C", code: "CCC", status: "active" });
  const base = { companyId: C._id, status: "active", emailVerified: true, passwordHash: "x", role: "employee" };
  const u1 = await M.User.create({ ...base, fullName: "One", email: "one@ccc.test" });
  const u2 = await M.User.create({ ...base, fullName: "Two", email: "two@ccc.test" });
  const t1 = M.signToken(u1);
  const t2 = M.signToken(u2);

  assert.equal((await call(t1, "get", "/api/auth/me")).status, 200);

  await M.User.updateOne({ _id: u1._id }, { status: "inactive" });
  assert.equal((await call(t1, "get", "/api/auth/me")).status, 401);

  await M.User.updateOne({ _id: u2._id }, { passwordChangedAt: new Date(Date.now() + 60000) });
  assert.equal((await call(t2, "get", "/api/auth/me")).status, 401);

  await M.User.updateOne({ _id: u2._id }, { $unset: { passwordChangedAt: 1 } });
  await M.Company.updateOne({ _id: C._id }, { status: "suspended" });
  assert.equal((await call(t2, "get", "/api/auth/me")).status, 403);
});

test("paid leave cannot exceed the yearly balance", async () => {
  await M.Company.updateOne({ _id: A.company._id }, { paidLeavePerYear: 1 });
  const leave = await M.LeaveRequest.create({
    companyId: A.company._id, userId: A.employee._id, startDate: "2030-03-01", endDate: "2030-03-02", days: 2, reason: "needs two days",
  });

  const tooMany = await call(A.adminToken, "patch", `/api/leaves/${leave._id}/review`, { decision: "approved", paid: true });
  assert.equal(tooMany.status, 400);

  const unpaid = await call(A.adminToken, "patch", `/api/leaves/${leave._id}/review`, { decision: "approved", paid: false });
  assert.equal(unpaid.status, 200);
  assert.equal(unpaid.body.data.leave.paid, false);

  const again = await call(A.adminToken, "patch", `/api/leaves/${leave._id}/review`, { decision: "approved" });
  assert.equal(again.status, 409);
});