import mongoose from "mongoose";

// A frozen copy of one employee's salary for one month.
const payrollSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    month: { type: String, required: true }, // "YYYY-MM"

    // Snapshot, so later edits to the employee never change an old payslip
    employeeName: { type: String, required: true },
    employeeCode: { type: String },
    position: { type: String },
    department: { type: String },
    companyName: { type: String },

    dailyRate: { type: Number, required: true },
    workingDays: { type: Number, required: true },
    earnedDays: { type: Number, required: true },
    earned: { type: Number, required: true },
    deducted: { type: Number, required: true }, // money lost to absences, for information

    bonus: { type: Number, default: 0, min: 0 },
    deduction: { type: Number, default: 0, min: 0 }, // advance, fine, etc.
    adjustNote: { type: String, trim: true, maxlength: 300 },
    netPay: { type: Number, required: true },

    status: { type: String, enum: ["closed", "paid"], default: "closed" },
    paidAt: { type: Date },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    days: { type: [mongoose.Schema.Types.Mixed], default: [] }, // day-by-day breakdown
  },
  { timestamps: true }
);

// One record per employee per month
payrollSchema.index({ userId: 1, month: 1 }, { unique: true });
payrollSchema.index({ companyId: 1, month: 1 });

payrollSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Payroll = mongoose.model("Payroll", payrollSchema);