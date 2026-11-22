import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "../.env");

// Locally this reads backend/.env. On a host (Render) there is no file,
// the platform provides the variables, so a missing file is fine.
const result = dotenv.config({ path: envPath, quiet: true });

const required = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  if (result.error) console.error(`No .env file found at: ${envPath}`);
  else if (!result.parsed || Object.keys(result.parsed).length === 0) {
    console.error(".env is empty or unreadable (save it as UTF-8 in VS Code).");
  }
  console.error(`Missing variables: ${missing.join(", ")}`);
  process.exit(1);
}
const superadminEmail = (process.env.SUPERADMIN_EMAIL || "").trim().toLowerCase();
const wantsApproval = process.env.REQUIRE_APPROVAL === "true";
if (wantsApproval && !superadminEmail) {
  console.warn("REQUIRE_APPROVAL=true but SUPERADMIN_EMAIL is empty. Approval is OFF. Set SUPERADMIN_EMAIL.");
}

export const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  clientUrl: process.env.CLIENT_URL,
  useGoogleDns: process.env.USE_GOOGLE_DNS === "true",

  // Email through SMTP (Gmail App Password locally)
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM,
  },

  // Email through the Brevo API (for free hosting where SMTP is blocked)
  brevo: {
    key: process.env.BREVO_API_KEY,
    senderEmail: process.env.BREVO_SENDER_EMAIL,
  },

  // Company approval: you (the superadmin) approve new companies
  // requireApproval: process.env.REQUIRE_APPROVAL === "true",
  // superadminEmail: (process.env.SUPERADMIN_EMAIL || "").trim().toLowerCase(),


  
  requireApproval: wantsApproval && Boolean(superadminEmail),
  superadminEmail,

  
};