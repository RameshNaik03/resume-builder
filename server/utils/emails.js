import { escapeHtml, maskEmail } from "./security.js";

// The emails the app sends, each as { subject, text, html }. Every email has a plain-text and an
// HTML version with the same words (mail providers trust a message more when both are there and
// match), a clear subject naming the app, short plain sentences, links shown as the address
// itself, and no images.

export const APP_NAME = "ResumeCraft";

// One email from its parts. `blocks` are paragraphs: a string, or { url } for a link, which is
// written out in full in both versions (so it can be copied, and nothing about it is hidden).
//   name   - the user's name, for "Hi <name>,"
//   reason - why they got it, the last line (e.g. "You're getting this because...")
function compose({ subject, name, blocks, reason }) {
  const textBlocks = [`Hi ${name},`, ...blocks.map((block) => (typeof block === "string" ? block : block.url)), APP_NAME, reason];
  const text = `${textBlocks.join("\n\n")}\n`;

  const paragraph = (inner, style = "") => `<p style="margin:0 0 16px;${style}">${inner}</p>`;
  const htmlBlocks = blocks.map((block) =>
    typeof block === "string"
      ? paragraph(escapeHtml(block))
      : paragraph(`<a href="${escapeHtml(block.url)}" style="color:#1d4ed8;word-break:break-all">${escapeHtml(block.url)}</a>`)
  );
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background:#ffffff;color:#1f2937;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">
<div style="max-width:560px;margin:0 auto">
${paragraph(`Hi ${escapeHtml(name)},`)}
${htmlBlocks.join("\n")}
${paragraph(APP_NAME)}
${paragraph(escapeHtml(reason), "color:#6b7280;font-size:13px")}
</div>
</body>
</html>
`;
  return { subject, text, html };
}

// POST /auth/forgot-password
export const resetPasswordEmail = ({ name, url, minutes }) =>
  compose({
    subject: `Reset your ${APP_NAME} password`,
    name,
    blocks: [
      `We received a request to reset the password for your ${APP_NAME} account. Open this link to choose a new password. It works once and expires in ${minutes} minutes:`,
      { url },
      "If you didn't ask for this, you can ignore this email. Your password won't change.",
    ],
    reason: `You're getting this email because a password reset was requested for your ${APP_NAME} account.`,
  });

// POST /account/email, to the new address
export const confirmEmailChangeEmail = ({ name, url, minutes }) =>
  compose({
    subject: `Confirm your new ${APP_NAME} email address`,
    name,
    blocks: [
      `Open this link to use this address for your ${APP_NAME} account. It works once and expires in ${minutes} minutes:`,
      { url },
      "If you didn't ask for this, you can ignore this email.",
    ],
    reason: `You're getting this email because someone asked to change a ${APP_NAME} account's email to this address.`,
  });

// POST /account/email, to the old address
export const emailChangingEmail = ({ name, newEmail }) =>
  compose({
    subject: `Your ${APP_NAME} email address is being changed`,
    name,
    blocks: [`Your email is being changed to ${maskEmail(newEmail)}. If this wasn't you, change your password.`],
    reason: `You're getting this email because it's the address on your ${APP_NAME} account.`,
  });

// Password changed (settings), with a link to reset it if it wasn't them
export const passwordChangedEmail = ({ name, forgotPasswordUrl }) =>
  compose({
    subject: `Your ${APP_NAME} password was changed`,
    name,
    blocks: [
      `The password for your ${APP_NAME} account was just changed, and every other device was logged out.`,
      "If this wasn't you, reset your password right away:",
      { url: forgotPasswordUrl },
    ],
    reason: `You're getting this email because it's the address on your ${APP_NAME} account.`,
  });

// DELETE /account
export const accountDeletedEmail = ({ name }) =>
  compose({
    subject: `Your ${APP_NAME} account was deleted`,
    name,
    blocks: [
      `Your ${APP_NAME} account and all its data (resumes, uploaded files, jobs, cover letters and photos) have been permanently deleted.`,
      `Thanks for using ${APP_NAME}.`,
    ],
    reason: `You're getting this email because it was the address on your ${APP_NAME} account.`,
  });
