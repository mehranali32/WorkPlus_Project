import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// A "User" is anyone who can log in: an admin or an employee.
const userSchema = new mongoose.Schema(
  {
    // ---------- Which company / workplace ----------
    // Every user belongs to ONE company. Every query filters by this,
    // so one company can never see another company's data.
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: [true, "Company is required"],
      index: true, // index = faster searches
    },
    // The workplace (office/site) where the employee marks attendance.
    workplaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workplace",
      index: true,
    },

    // ---------- Basic details ----------
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true, // removes extra spaces
      minlength: 2,
      maxlength: 100,
    },
    // Email must be unique in the whole system (one person = one account).
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Becomes true when the employee accepts the invite email.
    // Check-in requires this to be true.
    emailVerified: { type: Boolean, default: false },
    // Example: ACME-0001 (auto) or CEO (special). Unique per company only.
    employeeId: {
      type: String,
      uppercase: true,
      trim: true,
    },
    phone: { type: String, trim: true },

    // ---------- Password ----------
    // Only the HASH is stored, never the real password.
    // select:false means queries do not return it unless we ask.
    // Invited users have no password yet, so it is optional for them.
    passwordHash: {
      type: String,
      required: function () {
        return this.status !== "invited";
      },
      select: false,
    },
    // true = the user should change the password at next login
    mustChangePassword: { type: Boolean, default: false },

    // ---------- Role and status ----------
    role: {
      type: String,
      enum: ["admin", "employee"],
      default: "employee",
    },
    // invited  = email sent, not accepted yet
    // active   = can log in and work
    // inactive = deactivated by admin (history is kept)
    status: {
      type: String,
      enum: ["invited", "active", "inactive"],
      default: "active",
    },

    // ---------- Invitation link ----------
    // We store only a HASH of the invite token. The real token is only in the email.
    inviteTokenHash: { type: String, select: false, index: true },
    inviteExpiresAt: { type: Date }, // link stops working after this time

    // ---------- Forgot-password link ----------
    // Same idea as the invite: only a HASH is stored, the real token is in the email.
    resetTokenHash: { type: String, select: false, index: true },
    resetExpiresAt: { type: Date },
    // Set when the password is reset. Logins issued before this time are rejected,
    // so a stolen old session stops working.
    passwordChangedAt: { type: Date },

    // ---------- Job details ----------
    department: { type: String, trim: true },
    position: { type: String, trim: true }, // e.g. "Worker", "Operator"
    // Salary per working day, in your currency. Used by the salary system.
    // Example: worker 1200, operator 1500.
    dailyRate: { type: Number, default: 0, min: 0, max: 10000000 },

    profilePhoto: { type: String },
    joiningDate: { type: Date, default: Date.now }, // salary counts from this day
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Lets us write: user.password = "plain"; await user.save();
// The plain password is held in memory only, never saved.
userSchema.virtual("password").set(function (plain) {
  this._plainPassword = plain;
});

// Before saving, turn the plain password into a hash (cost 12 = slow on purpose,
// which makes password guessing hard).
userSchema.pre("validate", async function () {
  if (this._plainPassword) {
    this.passwordHash = await bcrypt.hash(this._plainPassword, 12);
  }
});

// Checks a typed password against the stored hash.
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// When a user is sent to the browser as JSON, remove secret fields.
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.inviteTokenHash;
    delete ret.resetTokenHash;
    delete ret.__v;
    return ret;
  },
});

// Employee ID must be unique INSIDE one company (two companies may both have "CEO").
// The filter lets admins exist without an employeeId.
userSchema.index(
  { companyId: 1, employeeId: 1 },
  { unique: true, partialFilterExpression: { employeeId: { $type: "string" } } }
);

export const User = mongoose.model("User", userSchema);