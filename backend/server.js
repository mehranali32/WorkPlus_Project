import { env } from "./config/env.js";
import app from "./app.js";
import { connectDB } from "./config/db.js";

// Show unexpected errors in the host's logs instead of dying silently
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  process.exit(1);
});

const start = async () => {
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });

  // Render sends SIGTERM on every deploy or restart: finish current requests, then stop
  process.on("SIGTERM", () => {
    console.log("SIGTERM received, shutting down");
    server.close(() => process.exit(0));
  });
};

start();