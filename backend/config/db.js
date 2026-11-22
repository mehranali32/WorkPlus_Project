import dns from "dns";
import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async () => {
  try {
    // Only needed on networks where the Atlas SRV lookup fails (USE_GOOGLE_DNS=true)
    if (env.useGoogleDns) {
      dns.setServers(["8.8.8.8", "8.8.4.4"]);
      console.log("Using Google DNS for database lookup");
    }

    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};