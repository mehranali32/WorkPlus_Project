import { Company } from "../models/Company.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendCompanyApprovedEmail } from "../services/email.service.js";
import { env } from "../config/env.js";

const STATUSES = ["pending", "awaiting_approval", "active", "suspended"];

export const listCompanies = asyncHandler(async (req, res) => {
  const filter = STATUSES.includes(req.query.status) ? { status: req.query.status } : {};
  const companies = await Company.find(filter).sort({ createdAt: -1 }).limit(200);
  const ids = companies.map((c) => c._id);

  const [admins, counts] = await Promise.all([
    User.find({ companyId: { $in: ids }, role: "admin" }).select("fullName email companyId"),
    User.aggregate([
      { $match: { companyId: { $in: ids }, role: "employee" } },
      { $group: { _id: "$companyId", n: { $sum: 1 } } },
    ]),
  ]);
  const adminOf = new Map(admins.map((a) => [String(a.companyId), a]));
  const countOf = new Map(counts.map((c) => [String(c._id), c.n]));

  res.json({
    success: true,
    data: {
      companies: companies.map((c) => ({
        _id: c._id,
        name: c.name,
        code: c.code,
        status: c.status,
        createdAt: c.createdAt,
        employees: countOf.get(String(c._id)) ?? 0,
        admin: adminOf.get(String(c._id)) ?? null,
      })),
    },
  });
});

export const setCompanyStatus = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError("Company not found", 404);
  if (String(company._id) === String(req.companyId)) {
    throw new AppError("You can't change your own company's status", 400);
  }
  if (company.status === "pending") {
    throw new AppError("This company hasn't verified its email yet", 400);
  }

  const wasWaiting = company.status === "awaiting_approval";
  company.status = req.body.status;
  await company.save();

  if (wasWaiting && company.status === "active") {
    const admin = await User.findOne({ companyId: company._id, role: "admin" });
    if (admin) {
      sendCompanyApprovedEmail({
        to: admin.email,
        fullName: admin.fullName,
        companyName: company.name,
        link: `${env.clientUrl}/login`,
      }).catch((err) => console.error("Approval email failed:", err.message));
    }
  }
  res.json({ success: true, message: `Company ${company.status}`, data: { company } });
});