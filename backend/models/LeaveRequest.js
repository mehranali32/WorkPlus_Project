import mongoose from "mongoose";

const leaveSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["sick", "casual", "annual", "emergency", "other"],
      default: "casual",
    },
    startDate: { type: String, required: true }, // "YYYY-MM-DD"
    endDate: { type: String, required: true },
    days: { type: Number, required: true },
    reason: { type: String, required: true, trim: true, minlength: 5, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    reviewNote: { type: String, trim: true, maxlength: 300 },

    // The new field to indicate if the leave is paid or unpaid. This will be decided by the admin at the time of approval.
        paid: { type: Boolean, default: false }, // decided by the admin at approval
  },
  { timestamps: true }
);

leaveSchema.index({ companyId: 1, status: 1, createdAt: -1 });
leaveSchema.index({ userId: 1, startDate: 1, endDate: 1 });

leaveSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const LeaveRequest = mongoose.model("LeaveRequest", leaveSchema);