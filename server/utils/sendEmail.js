import { Resend } from "resend";
import { APP_NAME } from "./emails.js";

// The sender when EMAIL_FROM isn't set: Resend's test address. It can only deliver to the email
// the Resend account was created with (see the README, "Email").
export const DEFAULT_FROM = `${APP_NAME} <onboarding@resend.dev>`;

// Sends an email through Resend (https://resend.com). Returns Resend's email id.
// Without RESEND_API_KEY (e.g. while developing) the email is printed to the terminal instead,
// so features like "forgot password" still work locally (returns null).
//
// Logs one line per email: "Email sent: id=<Resend id>" or "Email failed: <error name>", to
// match a log line to the email in Resend's dashboard. Never the address, the content (links
// carry tokens) or Resend's error message (it can name an address).
const sendEmail = async ({ to, subject, text, html }) => {
  // Read at send time (not import time), so the key from .env is always picked up
  if (!process.env.RESEND_API_KEY) {
    console.log(`\n--- Email (RESEND_API_KEY not set, not sent) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
    return null;
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  let result;
  try {
    result = await resend.emails.send({ from: process.env.EMAIL_FROM || DEFAULT_FROM, to, subject, text, html });
  } catch (error) {
    // Resend returns { error } for its own errors; this is anything else (e.g. the network)
    result = { error: { name: error?.name || "Error" } };
  }

  const { data, error } = result ?? {};
  if (error || !data?.id) {
    const name = error?.name || "no_email_id";
    console.error(`Email failed: ${name}`);
    throw new Error(`Resend: ${name}`);
  }
  console.log(`Email sent: id=${data.id}`);
  return data.id;
};

export default sendEmail;
