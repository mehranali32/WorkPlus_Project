import mongoose from "mongoose";
import "../config/env.js";
import { connectDB } from "../config/db.js";
import { User } from "../models/User.js";

const [email, newPassword] = process.argv.slice(2);

const run = async () => {
  if (!email || !newPassword || newPassword.length < 8) {
    console.error("Usage: npm run reset:password -- email@example.com NewPassword123");
    process.exit(1);
  }

  await connectDB();

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    console.error(`No user found with email: ${email}`);
  } else if (user.status === "invited") {
    console.error("This person hasn't accepted their invite yet. Resend the invite instead.");
  } else {
    user.password = newPassword;
    user.passwordChangedAt = new Date(); // old logins stop working
    await user.save();
    console.log(`Password updated for ${user.email} (role: ${user.role})`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

run();