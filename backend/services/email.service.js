import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const smtp =
  env.smtp.user && env.smtp.pass
    ? nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: { user: env.smtp.user, pass: env.smtp.pass },
      })
    : null;

if (env.brevo.key && !env.brevo.senderEmail) {
  console.error("BREVO_API_KEY is set but BREVO_SENDER_EMAIL is missing: emails will fail.");
}

if (smtp && !env.brevo.key) {
  smtp.verify().then(
    () => console.log("Email service ready (SMTP login OK)"),
    (err) => console.error("Email service FAILED:", err.message)
  );
}

// One place that sends every email. Order: Brevo API, then SMTP, then console (development).
const deliver = async ({ to, subject, text, html }) => {
  if (env.brevo.key) {
    if (!env.brevo.senderEmail) throw new Error("BREVO_SENDER_EMAIL is not set");

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.brevo.key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "WorkPluse", email: env.brevo.senderEmail },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(10000), // give up after 10 seconds
    });
    if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
    return { sent: true };
  }

  if (smtp) {
    const info = await smtp.sendMail({ from: env.smtp.from || env.smtp.user, to, subject, text, html });
    if (info.rejected.length > 0) throw new Error(`Rejected: ${info.rejected.join(", ")}`);
    return { sent: true };
  }

  console.log(`[DEV] Email not configured. To: ${to}\n${subject}\n${text}`);
  return { sent: false };
};

export const sendInviteEmail = ({ to, fullName, companyName, link }) =>
  deliver({
    to,
    subject: `${companyName} invited you to WorkPluse`,
    text: `Hello ${fullName},\n\n${companyName} has added you to WorkPluse attendance.\n\nOpen this link to create your password:\n${link}\n\nThis link works once and expires in 48 hours.`,
    html: `<p>Hello ${esc(fullName)},</p><p><b>${esc(companyName)}</b> has added you to WorkPluse attendance.</p>
      <p><a href="${link}">Create your password and activate your account</a></p><p>This link works once and expires in 48 hours.</p>`,
  });

export const sendCompanyVerifyEmail = ({ to, fullName, companyName, link }) =>
  deliver({
    to,
    subject: `Verify your email to activate ${companyName}`,
    text: `Hello ${fullName},\n\nOpen this link to verify your email and create your password:\n${link}\n\nThe link works once and expires in 48 hours. If you didn't register, ignore this email.`,
    html: `<p>Hello ${esc(fullName)},</p><p>Thanks for registering <b>${esc(companyName)}</b> on WorkPluse.</p>
      <p><a href="${link}">Verify your email and create your password</a></p><p>The link works once and expires in 48 hours.</p>`,
  });

export const sendResetEmail = ({ to, fullName, link }) =>
  deliver({
    to,
    subject: "Reset your WorkPluse password",
    text: `Hello ${fullName},\n\nOpen this link to choose a new password:\n${link}\n\nThe link works once and expires in 1 hour. If you didn't ask for this, ignore this email.`,
    html: `<p>Hello ${esc(fullName)},</p><p><a href="${link}">Choose a new password</a></p><p>The link works once and expires in 1 hour.</p>`,
  });

export const sendCompanyApprovedEmail = ({ to, fullName, companyName, link }) =>
  deliver({
    to,
    subject: `${companyName} has been approved`,
    text: `Hello ${fullName},\n\nYour company ${companyName} is approved. You can sign in now:\n${link}`,
    html: `<p>Hello ${esc(fullName)},</p><p><b>${esc(companyName)}</b> is approved.</p><p><a href="${link}">Sign in</a></p>`,
  });

// Tells you (the superadmin) that a company is waiting
export const sendApprovalRequestEmail = ({ to, companyName, adminName, adminEmail, link }) =>
  deliver({
    to,
    subject: `New company waiting for approval: ${companyName}`,
    text: `${companyName} (admin: ${adminName}, ${adminEmail}) verified their email and is waiting for approval.\n\nReview it here:\n${link}`,
    html: `<p><b>${esc(companyName)}</b> (admin: ${esc(adminName)}, ${esc(adminEmail)}) is waiting for approval.</p><p><a href="${link}">Review it</a></p>`,
  });