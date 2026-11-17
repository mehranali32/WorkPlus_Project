import mongoose from "mongoose";

// Helper: a time like "09:15" (24-hour). Rejects bad values like "25:99".
const timeField = (def) => ({
  type: String,
  default: def,
  match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM (24-hour)"],
});

// A "Workplace" is an office or site where employees mark attendance.
const workplaceSchema = new mongoose.Schema(
  {
    // Which company owns this workplace.
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, trim: true, maxlength: 200 },

    // ---------- Location check ----------
    // The center point of the workplace. Employees must be within
    // radiusMeters of it to check in.
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    radiusMeters: { type: Number, default: 100, min: 20, max: 5000 },

    // ---------- Time rules ----------
    // The server uses THIS timezone, not the employee's phone clock.
    timezone: { type: String, default: "Asia/Karachi" },
    openTime: timeField("08:00"), // attendance opens
    lateAfter: timeField("09:15"), // after this time, status = late
    closeTime: timeField("18:00"), // attendance closes
    // Days the workplace works. 0 = Sunday, 1 = Monday ... 6 = Saturday.
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5, 6] },

    // ---------- Salary rules ----------
    // Worked this many hours or more (check-out minus check-in) = full day pay.
    fullDayHours: { type: Number, default: 8, min: 1, max: 24 },
    // Worked at least this many hours but less than full = half day pay.
    // Less than this = no pay for that day.
    halfDayHours: { type: Number, default: 4, min: 0.5, max: 24 },

    // inactive workplaces cannot be used, but their history is kept.
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

// Two workplaces in the same company cannot share a name.
workplaceSchema.index({ companyId: 1, name: 1 }, { unique: true });

workplaceSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Workplace = mongoose.model("Workplace", workplaceSchema);