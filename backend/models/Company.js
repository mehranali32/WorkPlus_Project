import mongoose from "mongoose";

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9]{2,10}$/, "Code must be 2-10 letters or numbers"],
    },
    // pending           = admin has not verified their email yet
    // awaiting_approval = email verified, waiting for the superadmin
    // active            = in use
    // suspended         = blocked
    status: {
      type: String,
      enum: ["pending", "awaiting_approval", "active", "suspended"],
      default: "active",
    },
    currency: { type: String, trim: true, maxlength: 5, default: "PKR" },
    employeeCounter: { type: Number, default: 0 }, // only goes up, so IDs are never reused
    

      // The New one may be its own update, but for now we can just add it to the company model. It will be used in the future to calculate leave balances.
    paidLeavePerYear: { type: Number, default: 0, min: 0, max: 365 }, // 0 = all leave unpaid
  },
      
  { timestamps: true }
);

export const Company = mongoose.model("Company", companySchema);