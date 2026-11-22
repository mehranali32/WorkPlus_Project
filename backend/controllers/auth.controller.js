import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Company } from "../models/Company.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { COOKIE_NAME, cookieOptions, signToken } from "../utils/token.js";
import { generateInvite, generateResetToken, hashToken } from "../utils/invite.js";
import {
  sendCompanyVerifyEmail,
  sendResetEmail,
  sendApprovalRequestEmail,
} from "../services/email.service.js";
import { env } from "../config/env.js";
import { publicUser, companyBlockMessage } from "../utils/user.js";

// Used when the user is not found, so response time looks the same
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

// ---------- Public: a company registers itself ----------
// The account stays "pending" until the admin opens the link we email them,
// so fake emails can never activate.
export const registerCompany = asyncHandler(async (req, res) => {
  const { companyName, companyCode, fullName, email } = req.body;
  const now = new Date();

  // Remove expired, never-verified registrations
  const expired = await User.find({
    role: "admin",
    status: "invited",
    inviteExpiresAt: { $lt: now },
  }).select("companyId");
  if (expired.length) {
    await User.deleteMany({ _id: { $in: expired.map((u) => u._id) } });
    await Company.deleteMany({ _id: { $in: expired.map((u) => u.companyId) }, status: "pending" });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role === "admin" && existing.status === "invited") {
      // Same person trying again (e.g. lost the email): replace the old attempt
      await User.deleteOne({ _id: existing._id });
      await Company.deleteOne({ _id: existing.companyId, status: "pending" });
    } else {
      throw new AppError("This email is already registered", 409);
    }
  }

  if (await Company.exists({ code: companyCode })) {
    throw new AppError("This company code is already taken", 409);
  }

  const company = await Company.create({ name: companyName, code: companyCode, status: "pending" });
  const invite = generateInvite();
  try {
    await User.create({
      companyId: company._id,
      fullName,
      email,
      role: "admin",
      status: "invited",
      inviteTokenHash: invite.hash,
      inviteExpiresAt: invite.expiresAt,
    });
  } catch (err) {
    await Company.deleteOne({ _id: company._id }); // don't leave a half-made company
    throw err;
  }

  const link = `${env.clientUrl}/accept-invite?token=${invite.raw}`;
  if (env.nodeEnv === "development") console.log(`[DEV] Verify link: ${link}`);
  try {
    await sendCompanyVerifyEmail({ to: email, fullName, companyName, link });
  } catch (err) {
    console.error("Verification email failed:", err.message);
  }

  res.status(201).json({
    success: true,
    message: "Check your email to verify your address and finish registration.",
  });
});

// ---------- Login ----------
export const login = asyncHandler(async (req, res) => {
  const { identifier, password, companyCode } = req.body;
  let user = null;

  if (identifier.includes("@")) {
    user = await User.findOne({ email: identifier.toLowerCase() }).select("+passwordHash");
  } else {
    // Employee IDs repeat across companies, so the company code is required
    if (!companyCode) {
      throw new AppError("Company code is required when logging in with Employee ID", 400);
    }
    const company = await Company.findOne({ code: companyCode.toUpperCase() });
    if (company) {
      user = await User.findOne({
        companyId: company._id,
        employeeId: identifier.toUpperCase(),
      }).select("+passwordHash");
    }
  }

  // Must come BEFORE the password check: invited users have no password yet
  if (user?.status === "invited") throw new AppError("Please verify your email first", 403);

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.passwordHash || !valid) throw new AppError("Invalid credentials", 401);

  if (user.status !== "active") throw new AppError("Your account is deactivated", 403);

  const company = await Company.findById(user.companyId);
  if (!company || company.status !== "active") {
    throw new AppError(companyBlockMessage(company?.status), 403);
  }

  res.cookie(COOKIE_NAME, signToken(user), cookieOptions);
  res.json({ success: true, message: "Logged in", data: { user: publicUser(user), company } });
});

export const logout = (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: undefined });
  res.json({ success: true, message: "Logged out" });
};

export const getMe = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.user.companyId);
  res.json({ success: true, data: { user: publicUser(req.user), company } });
});

// ---------- Change own password ----------
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+passwordHash");

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError("Current password is incorrect", 401);
  }
  if (currentPassword === newPassword) {
    throw new AppError("New password must be different", 400);
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  // Old sessions (other devices) stop working. Rounded down to the second,
  // so the new cookie we issue below is still accepted.
  user.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await user.save();

  res.cookie(COOKIE_NAME, signToken(user), cookieOptions);
  res.json({ success: true, message: "Password changed" });
});

// ---------- Profile: name and phone only ----------
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  Object.assign(user, req.body);
  await user.save();
  const company = await Company.findById(user.companyId);
  res.json({ success: true, message: "Profile updated", data: { user: publicUser(user), company } });
});

// ---------- Invite links (employees AND new company admins) ----------
const findInvitedUser = (token) =>
  User.findOne({
    inviteTokenHash: hashToken(token),
    inviteExpiresAt: { $gt: new Date() },
    status: "invited",
  });

// The accept-invite page calls this to show the name and company
export const checkInvite = asyncHandler(async (req, res) => {
  const user = await findInvitedUser(req.params.token);
  if (!user) throw new AppError("This invitation is invalid or has expired", 400);

  const company = await Company.findById(user.companyId);
  res.json({
    success: true,
    data: {
      fullName: user.fullName,
      email: user.email,
      employeeId: user.employeeId,
      companyName: company.name,
      role: user.role, // the page shows different text for admins
    },
  });
});

// The person sets their password from the email link
export const acceptInvite = asyncHandler(async (req, res) => {
  const { token, password, phone } = req.body;
  const user = await findInvitedUser(token);
  if (!user) throw new AppError("This invitation is invalid or has expired", 400);

  const company = await Company.findById(user.companyId);
  if (!company || company.status === "suspended") {
    throw new AppError("Company account is suspended", 403);
  }

  // A new company goes live (or waits for approval) once its admin verifies the email.
  // The owner (SUPERADMIN_EMAIL) is never held back.
  let awaiting = false;
  if (company.status === "pending") {
    const isOwner = env.superadminEmail && user.email === env.superadminEmail;
    company.status = env.requireApproval && !isOwner ? "awaiting_approval" : "active";
    awaiting = company.status === "awaiting_approval";
    await company.save();
  }

  user.password = password;
  if (phone) user.phone = phone;
  user.status = "active";
  user.emailVerified = true;
  user.inviteTokenHash = undefined;
  user.inviteExpiresAt = undefined;
  await user.save();

  if (awaiting) {
    if (env.superadminEmail) {
      sendApprovalRequestEmail({
        to: env.superadminEmail,
        companyName: company.name,
        adminName: user.fullName,
        adminEmail: user.email,
        link: `${env.clientUrl}/admin/companies`,
      }).catch((err) => console.error("Approval notice failed:", err.message));
    }
    return res.json({
      success: true,
      message: "Email verified. Your company is waiting for approval.",
      data: { awaitingApproval: true },
    });
  }

  res.cookie(COOKIE_NAME, signToken(user), cookieOptions);
  res.json({ success: true, message: "Account activated", data: { user: publicUser(user), company } });
});

// ---------- Forgot password ----------
// Always gives the same answer, so nobody can use this page to discover who is registered.
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email, status: "active" });

  if (user) {
    const reset = generateResetToken();
    user.resetTokenHash = reset.hash;
    user.resetExpiresAt = reset.expiresAt;
    await user.save();

    const link = `${env.clientUrl}/reset-password?token=${reset.raw}`;
    if (env.nodeEnv === "development") console.log(`[DEV] Reset link: ${link}`);

    // Not awaited: the response time is the same whether the email exists or not
    sendResetEmail({ to: user.email, fullName: user.fullName, link }).catch((err) =>
      console.error("Reset email failed:", err.message)
    );
  }

  res.json({ success: true, message: "If that email is registered, we sent a reset link." });
});

// ---------- Reset password with the emailed link ----------
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  const user = await User.findOne({
    resetTokenHash: hashToken(token),
    resetExpiresAt: { $gt: new Date() },
    status: "active",
  });
  if (!user) throw new AppError("This reset link is invalid or has expired", 400);

  user.password = password;
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date(); // kicks out every old login session
  user.resetTokenHash = undefined; // the link works only once
  user.resetExpiresAt = undefined;
  await user.save();

  res.json({ success: true, message: "Password updated. You can sign in now." });
});

// ---------- Profile photo ----------
export const setPhoto = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.profilePhoto = req.body.photo;
  await user.save();
  const company = await Company.findById(user.companyId);
  res.json({ success: true, message: "Photo updated", data: { user: publicUser(user), company } });
});

export const removePhoto = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.profilePhoto = undefined;
  await user.save();
  const company = await Company.findById(user.companyId);
  res.json({ success: true, message: "Photo removed", data: { user: publicUser(user), company } });
});

// ---------- Company settings (admin only): currency ----------
// export const updateCompany = asyncHandler(async (req, res) => {
//   const company = await Company.findByIdAndUpdate(
//     req.companyId,
//     { currency: req.body.currency },
//     { new: true }
//   );
//   res.json({ success: true, message: "Company updated", data: { company } });
// });

export const updateCompany = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.currency !== undefined) update.currency = req.body.currency;
  if (req.body.paidLeavePerYear !== undefined) update.paidLeavePerYear = req.body.paidLeavePerYear;
  const company = await Company.findByIdAndUpdate(req.companyId, update, { new: true });
  res.json({ success: true, message: "Company updated", data: { company } });
});