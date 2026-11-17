import mongoose from "mongoose";
import "../config/env.js";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";
import { Company } from "../models/Company.js";

const {
  ADMIN_NAME = "System Admin",
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  COMPANY_NAME,
  COMPANY_CODE,
} = process.env;

const run = async () => {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !COMPANY_NAME || !COMPANY_CODE) {
    console.error("Set ADMIN_EMAIL, ADMIN_PASSWORD, COMPANY_NAME, COMPANY_CODE in .env");
    process.exit(1);
  }
  if (ADMIN_PASSWORD.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  await connectDB();
  await Company.syncIndexes();
  await User.syncIndexes(); // drops the old employeeId index, builds the new one

  let company = await Company.findOne({ code: COMPANY_CODE.toUpperCase() });
  if (!company) {
    company = await Company.create({ name: COMPANY_NAME, code: COMPANY_CODE });
    console.log(`Company created: ${company.name} (${company.code})`);
  } else {
    console.log(`Company exists: ${company.name} (${company.code})`);
  }

  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    if (!existing.companyId) {
      existing.companyId = company._id; // fixes the admin from the first seed
      await existing.save();
      console.log(`Existing admin linked to ${company.code}`);
    } else {
      console.log(`Admin already exists: ${existing.email}`);
    }
  } else {
    const admin = new User({
      fullName: ADMIN_NAME,
      email: ADMIN_EMAIL,
      role: "admin",
      companyId: company._id,
    });
    admin.password = ADMIN_PASSWORD;
    await admin.save();
    console.log(`Admin created: ${admin.email} for ${company.code}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run();