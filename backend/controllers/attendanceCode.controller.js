import { AttendanceCode } from "../models/AttendanceCode.js";
import { Workplace } from "../models/Workplace.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { generateCode, hashCode, ROTATE_SECONDS, currentWindow, rotatingCode } from "../utils/code.js";

export const createCode = asyncHandler(async (req, res) => {
  const { workplaceId, validForHours } = req.body;

  const workplace = await Workplace.findOne({
    _id: workplaceId,
    companyId: req.companyId,
    status: "active",
  });
  if (!workplace) throw new AppError("Workplace not found", 404);

  const now = new Date();

  // Regenerating replaces the old code immediately
  await AttendanceCode.updateMany(
    { companyId: req.companyId, workplaceId, active: true },
    { active: false }
  );

  const code = generateCode();
  const doc = await AttendanceCode.create({
    companyId: req.companyId,
    workplaceId,
    codeHash: hashCode(workplaceId, code),
    validFrom: now,
    expiresAt: new Date(now.getTime() + validForHours * 60 * 60 * 1000),
    createdBy: req.user._id,
  });

  // The plain code is returned ONCE. Only its hash is stored.
  res.status(201).json({
    success: true,
    message: "Code generated. Show it to employees now, it cannot be viewed again.",
    data: { id: doc._id, code, workplace: workplace.name, expiresAt: doc.expiresAt },
  });
});

export const getActiveCodes = asyncHandler(async (req, res) => {
  const codes = await AttendanceCode.find({
    companyId: req.companyId,
    active: true,
    expiresAt: { $gt: new Date() },
  }).populate("workplaceId", "name");

  res.json({ success: true, data: { codes } });
});

export const deactivateCode = asyncHandler(async (req, res) => {
  const code = await AttendanceCode.findOneAndUpdate(
    { _id: req.params.id, companyId: req.companyId },
    { active: false },
    { new: true }
  );
  if (!code) throw new AppError("Code not found", 404);
  res.json({ success: true, message: "Code deactivated" });
});


// GET /api/attendance-codes/live/:workplaceId  (admin only, used by the display screen)
export const getLiveCode = asyncHandler(async (req, res) => {
  const workplace = await Workplace.findOne({
    _id: req.params.workplaceId,
    companyId: req.companyId,
    status: "active",
  });
  if (!workplace) throw new AppError("Workplace not found", 404);

  const secondsLeft = ROTATE_SECONDS - (Math.floor(Date.now() / 1000) % ROTATE_SECONDS);
  res.json({
    success: true,
    data: {
      code: rotatingCode(workplace._id, currentWindow()),
      secondsLeft,
      periodSeconds: ROTATE_SECONDS,
      workplace: workplace.name,
    },
  });
});