// Emails: the templates (plain text + HTML with the same words, clear subjects, visible links,
// no images), sendEmail's one log line per email (the Resend id or the error name, never an
// address, a link's token or Resend's error message), and a real "forgot password" request.
// Resend is replaced by a local stand-in (the SDK's RESEND_BASE_URL), so nothing is sent.
//
// Run: node --test tests/email.test.js (in server/; part of npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { startApi, register } from "./helpers/api.js";
import { APP_NAME, accountDeletedEmail, confirmEmailChangeEmail, emailChangingEmail, passwordChangedEmail, resetPasswordEmail } from "../utils/emails.js";
import sendEmail, { DEFAULT_FROM } from "../utils/sendEmail.js";

const TOKEN = "a".repeat(64);
const RESET_URL = `https://app.example.com/reset-password/${TOKEN}`;
const SAMPLES = {
  reset: resetPasswordEmail({ name: "Nina", url: RESET_URL, minutes: 15 }),
  confirm: confirmEmailChangeEmail({ name: "Nina", url: `https://app.example.com/confirm-email/${TOKEN}`, minutes: 30 }),
  changing: emailChangingEmail({ name: "Nina", newEmail: "new-nina@example.com" }),
  passwordChanged: passwordChangedEmail({ name: "Nina", forgotPasswordUrl: "https://app.example.com/forgot-password" }),
  deleted: accountDeletedEmail({ name: "Nina" }),
};

// The HTML's visible words: tags removed, entities decoded, spaces collapsed
const visibleText = (html) =>
  html
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" })[entity])
    .replace(/\s+/g, " ")
    .trim();
const words = (text) => text.replace(/\s+/g, " ").trim();

test("email templates: plain text and HTML, clear and plain", async (t) => {
  for (const [name, email] of Object.entries(SAMPLES)) {
    await t.test(name, () => {
      assert.ok(email.subject.includes(APP_NAME), `the subject names the app: ${email.subject}`);
      assert.doesNotMatch(email.subject, /[!]|free|urgent|act now|click here|winner|guarantee/i, "no spammy wording in the subject");
      assert.ok(email.text.startsWith("Hi Nina,\n\n"), "the text version starts with the greeting");
      assert.doesNotMatch(email.text, /<[a-z/!]/i, "the text version has no HTML");
      assert.equal(visibleText(email.html), words(email.text), "the HTML shows the same words as the text version");
      assert.doesNotMatch(email.html, /<img|background-image|<script|<form/i, "no images, scripts or forms");
      assert.doesNotMatch(`${email.text} ${email.html}`, /click here|free|urgent|act now|!!/i, "no spammy wording");
      assert.match(email.html, /^<!doctype html>/, "a full HTML document");
    });
  }

  await t.test("the reset link is a normal, visible link in both versions", () => {
    const { text, html, subject } = SAMPLES.reset;
    assert.equal(subject, `Reset your ${APP_NAME} password`);
    assert.ok(text.split("\n").includes(RESET_URL), "the link is on its own line in the text version");
    assert.ok(html.includes(`<a href="${RESET_URL}" style="color:#1d4ed8;word-break:break-all">${RESET_URL}</a>`), "the link text is the address itself");
    assert.match(text, /expires in 15 minutes/);
    assert.match(text, /If you didn't ask for this, you can ignore this email\. Your password won't change\./);
  });

  await t.test("the user's name can't inject HTML", () => {
    const { html, text } = resetPasswordEmail({ name: '<b>Nina</b> & "co"', url: RESET_URL, minutes: 15 });
    assert.ok(html.includes("Hi &lt;b&gt;Nina&lt;/b&gt; &amp; &quot;co&quot;,"));
    assert.ok(!html.includes("<b>Nina"));
    assert.ok(text.startsWith('Hi <b>Nina</b> & "co",'), "the text version keeps the name as typed");
  });

  await t.test("the old address is told about an email change, with the new one masked", () => {
    const { text } = SAMPLES.changing;
    assert.match(text, /Your email is being changed to n\*\*\*@example\.com\. If this wasn't you, change your password\./);
    assert.ok(!text.includes("new-nina@"));
  });
});

// A stand-in for Resend's API (POST /emails). `reply(body)` returns [status, json].
async function fakeResend(t, reply) {
  const received = [];
  const server = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || "{}");
    received.push({ method: req.method, url: req.url, auth: req.headers.authorization, body });
    const [status, json] = reply(body);
    res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(json));
  });
  server.listen(0);
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { received, url: `http://localhost:${server.address().port}` };
}

// Collects console.log / console.error lines (restored when `t` ends)
function captureLogs(t) {
  const lines = [];
  const real = { log: console.log, error: console.error };
  console.log = (...args) => lines.push(args.join(" "));
  console.error = (...args) => lines.push(args.join(" "));
  t.after(() => Object.assign(console, real));
  return lines;
}

// Sets environment variables for the test `t` (restored when it ends)
function useEnv(t, values) {
  const before = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("sendEmail: one log line, the Resend id or the error name", async (t) => {
  await t.test("sent: both versions go to Resend, and the log line is the id", async (t) => {
    const resend = await fakeResend(t, () => [200, { id: "4ef9a417-02e9-4d39-ad75-9611e0fcc33c" }]);
    useEnv(t, { RESEND_API_KEY: "re_test_key", RESEND_BASE_URL: resend.url, EMAIL_FROM: undefined });
    const logs = captureLogs(t);

    const id = await sendEmail({ to: "nina@example.com", ...SAMPLES.reset });

    assert.equal(id, "4ef9a417-02e9-4d39-ad75-9611e0fcc33c");
    assert.deepEqual(logs, ["Email sent: id=4ef9a417-02e9-4d39-ad75-9611e0fcc33c"]);
    const [request] = resend.received;
    assert.equal(request.method, "POST");
    assert.equal(request.url, "/emails");
    assert.equal(request.auth, "Bearer re_test_key");
    assert.equal(request.body.from, DEFAULT_FROM);
    assert.equal(DEFAULT_FROM, "ResumeCraft <onboarding@resend.dev>");
    assert.equal(request.body.text, SAMPLES.reset.text, "the plain-text version is sent");
    assert.equal(request.body.html, SAMPLES.reset.html, "the HTML version is sent");
    assert.equal(request.body.subject, "Reset your ResumeCraft password");
  });

  await t.test("EMAIL_FROM is the sender when set", async (t) => {
    const resend = await fakeResend(t, () => [200, { id: "id-2" }]);
    useEnv(t, { RESEND_API_KEY: "re_test_key", RESEND_BASE_URL: resend.url, EMAIL_FROM: "ResumeCraft <hello@mail.example.com>" });
    captureLogs(t);
    await sendEmail({ to: "nina@example.com", ...SAMPLES.deleted });
    assert.equal(resend.received[0].body.from, "ResumeCraft <hello@mail.example.com>");
  });

  await t.test("refused by Resend: the error name only, never its message (it can name an address)", async (t) => {
    const resend = await fakeResend(t, () => [
      403,
      { statusCode: 403, name: "validation_error", message: "You can only send testing emails to your own email address (owner@example.com)." },
    ]);
    useEnv(t, { RESEND_API_KEY: "re_test_key", RESEND_BASE_URL: resend.url });
    const logs = captureLogs(t);

    await assert.rejects(sendEmail({ to: "nina@example.com", ...SAMPLES.reset }), (error) => {
      assert.equal(error.message, "Resend: validation_error");
      return true;
    });
    assert.deepEqual(logs, ["Email failed: validation_error"]);
  });

  await t.test("Resend unreachable: still one line, with the error's name", async (t) => {
    const resend = await fakeResend(t, () => [200, {}]);
    useEnv(t, { RESEND_API_KEY: "re_test_key", RESEND_BASE_URL: "http://127.0.0.1:9" }); // Nothing listens on port 9
    const logs = captureLogs(t);
    await assert.rejects(sendEmail({ to: "nina@example.com", ...SAMPLES.reset }), /^Error: Resend: \S+$/);
    assert.equal(logs.length, 1, JSON.stringify(logs));
    assert.match(logs[0], /^Email failed: \S+$/);
    assert.equal(resend.received.length, 0);
  });

  await t.test("an answer without an id counts as a failure", async (t) => {
    const resend = await fakeResend(t, () => [200, {}]);
    useEnv(t, { RESEND_API_KEY: "re_test_key", RESEND_BASE_URL: resend.url });
    const logs = captureLogs(t);
    await assert.rejects(sendEmail({ to: "nina@example.com", ...SAMPLES.reset }), /Resend: no_email_id/);
    assert.deepEqual(logs, ["Email failed: no_email_id"]);
  });
});

test("forgot password sends the ResumeCraft reset email and logs only its id", async (t) => {
  const base = await startApi(t, "email");
  const resend = await fakeResend(t, () => [200, { id: "reset-email-id" }]);
  await register(base, "reset-me@example.com", "Nina");
  useEnv(t, { RESEND_API_KEY: "re_test_key", RESEND_BASE_URL: resend.url, EMAIL_FROM: undefined, CLIENT_URL: "https://app.example.com" });
  const logs = captureLogs(t);

  const res = await fetch(`${base}/auth/forgot-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "reset-me@example.com" }) });
  assert.equal(res.status, 200);

  assert.equal(resend.received.length, 1, "one email");
  const { body } = resend.received[0];
  assert.deepEqual(body.to, "reset-me@example.com");
  assert.equal(body.subject, "Reset your ResumeCraft password");
  const link = body.text.match(/https:\/\/app\.example\.com\/reset-password\/([a-f0-9]{64})/);
  assert.ok(link, "the plain-text version has the reset link");
  assert.ok(body.html.includes(`>${link[0]}</a>`), "the HTML version shows the same link");

  const emailLogs = logs.filter((line) => /email/i.test(line));
  assert.deepEqual(emailLogs, ["Email sent: id=reset-email-id"]);
  const everything = logs.join("\n");
  assert.ok(!everything.includes("reset-me@"), "no address in the logs");
  assert.ok(!everything.includes(link[1]), "no token in the logs");
  assert.ok(!everything.includes("re_test_key"), "no key in the logs");
});
