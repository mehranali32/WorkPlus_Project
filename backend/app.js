import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import workplaceRoutes from "./routes/workplace.routes.js";
import attendanceCodeRoutes from "./routes/attendanceCode.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import leaveRoutes from "./routes/leave.routes.js";
import salaryRoutes from "./routes/salary.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import payrollRoutes from "./routes/payroll.routes.js";
import superadminRoutes from "./routes/superadmin.routes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Behind a hosting proxy: needed so rate limits see the real visitor IP
// and secure cookies work
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));

// Profile photos are about 10-20 KB, so this one path gets a bigger limit.
// It must come BEFORE the general limit below.
app.use("/api/auth/photo", express.json({ limit: "200kb" }));

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

if (env.nodeEnv === "development") app.use(morgan("dev"));

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, try again later." },
  })
);

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "WorkPluse API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/workplaces", workplaceRoutes);
app.use("/api/attendance-codes", attendanceCodeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/salary", salaryRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/superadmin", superadminRoutes);

// Any unknown /api address gets a JSON 404 (not the React page)
app.use("/api", notFound);

// ---- Serve the built frontend in production ----
if (env.nodeEnv === "production") {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../frontend/dist");
  app.use(express.static(dist));
  // Any non-API address returns the React app (so /admin/employees works on refresh)
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use(notFound);
app.use(errorHandler);

export default app;