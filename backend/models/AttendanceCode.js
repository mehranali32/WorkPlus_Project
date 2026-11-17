import mongoose from "mongoose";

const attendanceCodeSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    workplaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workplace", required: true },
    codeHash: { type: String, required: true, select: false },
    validFrom: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

attendanceCodeSchema.index({ workplaceId: 1, active: 1, expiresAt: 1 });
// MongoDB deletes old codes automatically 7 days after they expire
attendanceCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export const AttendanceCode = mongoose.model("AttendanceCode", attendanceCodeSchema);