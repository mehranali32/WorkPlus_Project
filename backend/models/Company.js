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
       status: { type: String, enum: ["pending", "awaiting_approval", "active", "suspended"], default: "active" },
    currency: { type: String, trim: true, maxlength: 5, default: "PKR" },
    employeeCounter: { type: Number, default: 0 }, // only goes up, so IDs are never reused
      
  },
  { timestamps: true }
);

export const Company = mongoose.model("Company", companySchema);