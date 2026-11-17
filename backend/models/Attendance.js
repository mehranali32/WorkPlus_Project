import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workplaceId: { type: mongoose.Schema.Types.ObjectId, ref: "Workplace", required: true },
    date: { type: String, required: true }, // workplace-local date, "YYYY-MM-DD"
    checkInAt: { type: Date, required: true },
    checkOutAt: { type: Date },
    arrivalStatus: { type: String, enum: ["present", "late"], required: true },
    status: {
      type: String,
      enum: ["present", "late", "absent", "pending", "rejected"],
      default: "present",
    },
    reviewStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    reviewNote: { type: String, trim: true, maxlength: 300 },
    verification: {
      codeValid: { type: Boolean, default: true },
      distanceMeters: { type: Number },
      accuracy: { type: Number },
    },
    latitude: { type: Number },
    longitude: { type: Number },
    checkOutDistanceMeters: { type: Number },
  },
  { timestamps: true }
);

// One record per employee per day: blocks duplicates even under double-clicks
attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ companyId: 1, date: -1 });

attendanceSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Attendance = mongoose.model("Attendance", attendanceSchema);