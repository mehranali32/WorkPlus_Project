import crypto from "crypto";

export const INVITE_HOURS = 48;

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const generateInvite = () => {
  const raw = crypto.randomBytes(32).toString("hex");
  return {
    raw, // goes in the email only
    hash: hashToken(raw), // this is what the database stores
    expiresAt: new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000),
  };
};
export const RESET_MINUTES = 60;

export const generateResetToken = () => {
  const raw = crypto.randomBytes(32).toString("hex");
  return {
    raw,
    hash: hashToken(raw),
    expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
  };
};