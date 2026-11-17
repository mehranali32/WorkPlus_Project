import mongoose from "mongoose";

const overrideSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // "YYYY-MM-DD"
    payFraction: { type: Number, enum: [0, 0.5, 1], required: true },
    reason: { type: String, required: true, trim: true, minlength: 3, maxlength: 300 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// One admin decision per employee per day
overrideSchema.index({ userId: 1, date: 1 }, { unique: true });

overrideSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const SalaryOverride = mongoose.model("SalaryOverride", overrideSchema);