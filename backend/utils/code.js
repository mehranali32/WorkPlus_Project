import crypto from "crypto";
import { env } from "../config/env.js";

// Keyed hash, so a stolen database can't be used to read codes
export const hashCode = (workplaceId, code) =>
  crypto.createHmac("sha256", env.jwtSecret).update(`${workplaceId}:${code}`).digest("hex");

export const generateCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");
// ---------- Rotating code (for the display screen) ----------
// Nothing is stored. The code is calculated from a secret + the current time window,
// so the server can always check it, and it changes every ROTATE_SECONDS.
export const ROTATE_SECONDS = 120;

export const currentWindow = (nowMs = Date.now()) => Math.floor(nowMs / 1000 / ROTATE_SECONDS);

export const rotatingCode = (workplaceId, windowIndex) => {
  const digest = crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`rotating:${workplaceId}:${windowIndex}`)
    .digest();
  return String(digest.readUInt32BE(0) % 1000000).padStart(6, "0");
};