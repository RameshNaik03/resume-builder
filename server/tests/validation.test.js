// Request body validation (middleware/validate.js + validation/schemas.js): every field of every
// route that reads a body, sent with the wrong type (a number, a list, an object, null) or left
// out when it's required, gets a 400 that names the field. Never a 500.
import { test } from "node:test";
import { checker, register, startApi } from "./helpers/api.js";

// Wrong values for each kind of field. A list field gets a list of numbers (a list is right for
// it) and an object field gets text instead of an object.
const WRONG = {
  text: [42, ["a"], { a: 1 }, null],
  nullableText: [42, ["a"], { a: 1 }],
  list: [42, [42], { a: 1 }, null],
  object: [42, "text", ["a"], null],
  nullableObject: [42, "text", ["a"]],
  number: ["5", [5], { a: 1 }, null],
  nullableNumber: ["5", [5], { a: 1 }],
  int: [1.5, "1", [1], { a: 1 }, null],
  boolean: [42, "yes", ["a"], { a: 1 }, null],
};

const ID = "6650f0f0f0f0f0f0f0f0f0f0"; // Any well-formed id: the body is checked before the lookup
const JOB_DESCRIPTION = "We are hiring a frontend engineer to build accessible React interfaces with TypeScript, work closely with designers and backend engineers, write tests, review code and improve performance across our web application used by thousands of customers every day.";

// Each route: its method and path, who calls it, a valid body, and its fields by kind.
// required: fields that may not be left out.
const ROUTES = [
  // Auth (no login)
  { method: "POST", path: "/auth/register", auth: "none", valid: { name: "N", email: "n@example.com", password: "secret123" }, fields: { name: "text", email: "text", password: "text" }, required: ["name", "email", "password"] },
  { method: "POST", path: "/auth/login", auth: "none", valid: { email: "n@example.com", password: "secret123" }, fields: { email: "text", password: "text" }, required: ["email", "password"] },
  { method: "POST", path: "/auth/forgot-password", auth: "none", valid: { email: "n@example.com" }, fields: { email: "text" }, required: ["email"] },
  { method: "POST", path: "/auth/reset-password/abc", auth: "none", valid: { password: "secret123" }, fields: { password: "text" }, required: ["password"] },

  // Account
  { method: "PATCH", path: "/account/profile", valid: { name: "N" }, fields: { name: "text", phone: "text", location: "text", linkedin: "text", github: "text", website: "text", removeAvatar: "boolean" } },
  { method: "PATCH", path: "/account/preferences", valid: { theme: "light" }, fields: { theme: "text", language: "text", defaultTemplate: "text", dateFormat: "nullableText" } },
  { method: "POST", path: "/account/email", valid: { newEmail: "new@example.com", currentPassword: "secret123" }, fields: { newEmail: "text", currentPassword: "text" }, required: ["newEmail", "currentPassword"] },
  { method: "POST", path: "/account/email/confirm", valid: { token: "abc" }, fields: { token: "text" } },
  { method: "POST", path: "/account/password", valid: { currentPassword: "secret123", newPassword: "secret456" }, fields: { currentPassword: "text", newPassword: "text" }, required: ["currentPassword", "newPassword"] },
  { method: "DELETE", path: "/account", valid: { currentPassword: "secret123", confirm: "DELETE" }, fields: { currentPassword: "text", confirm: "text" }, required: ["currentPassword", "confirm"] },

  // Resumes (create and update take the same fields)
  ...["POST /resumes", `PUT /resumes/${ID}`].map((route) => {
    const [method, path] = route.split(" ");
    return {
      method,
      path,
      valid: { title: "T", skillLevels: [{ name: "React", level: 3 }] },
      fields: {
        title: "text", template: "text", personalInfo: "object", "personalInfo.fullName": "text", "personalInfo.email": "text", "personalInfo.website": "text",
        summary: "text", experience: "list", "experience.0": "object", "experience.0.company": "text", "experience.0.bullets": "list",
        education: "list", "education.0.school": "text", skills: "list", skillLevels: "list", "skillLevels.0.name": "text", "skillLevels.0.level": "number",
        projects: "list", "projects.0.description": "text", additional: "list", "additional.0.items": "list", design: "object",
      },
    };
  }),
  { method: "POST", path: "/resumes/delete-many", valid: { resumeIds: [ID] }, fields: { resumeIds: "list", jobIds: "list" } },

  // ATS (analyze also takes multipart; see the end)
  { method: "POST", path: "/ats/analyze", valid: { resumeId: ID }, fields: { resumeId: "text", originalOf: "text", jobDescription: "text", jobTitle: "text" }, freshUserPerField: true },
  { method: "POST", path: "/ats/optimize", valid: { resumeId: ID }, fields: { resumeId: "text", parsedResume: "object", fileName: "text", originalScore: "number", failedChecks: "list", headerFooterText: "list", jobDescription: "text", jobTitle: "text" } },
  { method: "PATCH", path: `/ats/review/${ID}`, valid: { decisions: [{ id: "change-1", status: "accepted" }] }, fields: { decisions: "list", "decisions.0": "object", "decisions.0.id": "text", "decisions.0.status": "text", selectedSkills: "list" } },

  // Jobs
  { method: "POST", path: "/jobs/analyze", valid: { jobDescription: JOB_DESCRIPTION }, fields: { jobDescription: "text" }, required: ["jobDescription"] },
  { method: "POST", path: "/jobs/options", valid: { resumeId: ID, job: { description: JOB_DESCRIPTION } }, fields: { resumeId: "text", job: "object", "job.description": "text", "job.analysis": "nullableObject" }, required: ["resumeId", "job", "job.description"] },
  {
    method: "POST",
    path: "/jobs/tailor",
    valid: { resumeId: ID, job: { description: JOB_DESCRIPTION }, options: {} },
    fields: {
      resumeId: "text", job: "object", "job.description": "text", "job.analysis": "nullableObject", options: "object",
      "options.strength": "text", "options.featuredSkills": "list", "options.excludedProjects": "list", "options.maxBulletsPerJob": "nullableNumber",
      "options.template": "nullableText", "options.language": "text", "options.fitOnePage": "boolean",
      strength: "text", fitOnePage: "boolean", title: "text", replaceJobId: "nullableText",
    },
    required: ["resumeId", "job", "job.description"],
  },
  { method: "POST", path: "/jobs/confirm-skill", valid: { jobId: ID, skill: "Docker", note: "used it at work", placement: "skills", target: { type: "job", id: "x" } }, fields: { jobId: "text", skill: "text", note: "text", placement: "text", target: "object", "target.type": "text", "target.id": "text", bullet: "text" }, required: ["jobId", "skill", "note", "placement"] },
  { method: "POST", path: `/jobs/${ID}/decline-skill`, valid: { skill: "Docker" }, fields: { skill: "text" }, required: ["skill"] },

  // Cover letters
  ...[
    ["POST", "/cover-letters", { resumeId: ID }, { resumeId: "text", jobId: "nullableText" }, ["resumeId"]],
    ["PUT", `/cover-letters/${ID}`, { title: "T" }, { resumeId: "text", jobId: "nullableText" }, []],
    ["POST", "/cover-letters/generate", { jobId: ID }, { jobId: "text", resumeId: "text" }, ["jobId"]],
    ["POST", `/cover-letters/${ID}/regenerate`, {}, {}, []],
  ].map(([method, path, valid, ids, required]) => ({
    method,
    path,
    valid,
    fields: {
      ...ids,
      ...Object.fromEntries(["title", "recipientName", "recipientSalutation", "companyName", "subject", "date", "body", "tone", "length", "language", "whyCompany", "achievement", "companyInterest", "availability", "salary"].map((field) => [field, "text"])),
    },
    required,
  })),
  { method: "POST", path: `/cover-letters/${ID}/opening`, valid: { index: 1 }, fields: { index: "int" }, required: ["index"] },
];

// A copy of `body` with `value` at a dotted path ("experience.0.company"); undefined removes it
function withValue(body, path, value) {
  const copy = structuredClone(body);
  const keys = path.split(".");
  let node = copy;
  keys.slice(0, -1).forEach((key, i) => {
    const nextIsIndex = /^\d+$/.test(keys[i + 1]);
    if (node[key] === undefined || node[key] === null || typeof node[key] !== "object") node[key] = nextIsIndex ? [] : {};
    node = node[key];
  });
  const last = keys.at(-1);
  if (value === undefined) delete node[last];
  else node[last] = value;
  return copy;
}

// "experience.0.company" -> "experience[0].company" (how messages name a field)
const label = (path) => path.replace(/\.(\d+)/g, "[$1]");

test("request bodies: wrong types and missing fields are a 400 naming the field, never a 500", async (t) => {
  const base = await startApi(t, "validation");
  const check = checker(t);
  const token = await register(base, "validation@example.com");
  let extraUsers = 0;
  const freshToken = () => register(base, `validation-${++extraUsers}@example.com`);

  const send = async (route, body, as) => {
    const headers = { "Content-Type": "application/json" };
    if (route.auth !== "none") headers.Authorization = `Bearer ${as ?? token}`;
    const res = await fetch(base + route.path, { method: route.method, headers, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };

  for (const route of ROUTES) {
    const name = `${route.method} ${route.path}`;
    const results = [];
    for (const [field, kind] of Object.entries(route.fields)) {
      // ATS checks are limited to 15 an hour per user: each field gets its own user
      const as = route.freshUserPerField ? await freshToken() : undefined;
      for (const value of WRONG[kind]) {
        const r = await send(route, withValue(route.valid, field, value), as);
        results.push({ field, value, status: r.status, message: r.body.message, ok: r.status === 400 && r.body.message?.includes(label(field)) });
      }
    }
    for (const field of route.required ?? []) {
      const r = await send(route, withValue(route.valid, field, undefined));
      results.push({ field, value: "(missing)", status: r.status, message: r.body.message, ok: r.status === 400 && r.body.message === `${label(field)} is required.` });
    }
    const failed = results.filter((result) => !result.ok);
    await check(`${name}: ${results.length} wrong or missing values -> 400 naming the field`, failed.length === 0, failed.slice(0, 3));
  }

  // The body itself must be a JSON object
  const r = await send(ROUTES[1], ["a"]);
  await check("a JSON list as the body -> 400", r.status === 400 && r.body.message === "The request body must be a JSON object.", r.body.message);

  // Clear messages for the person reading them
  const typed = await send(ROUTES[1], { email: 42, password: "secret123" });
  await check('a number for email -> "email must be text."', typed.body.message === "email must be text.", typed.body.message);
  const nested = await send(ROUTES.find((route) => route.path === `/ats/review/${ID}`), { decisions: [null] });
  await check('decisions: [null] -> "decisions[0] must be an object."', nested.status === 400 && nested.body.message === "decisions[0] must be an object.", nested.body.message);

  // Multipart: a repeated form field arrives as a list
  const form = new FormData();
  form.append("jobDescription", JOB_DESCRIPTION);
  form.append("jobDescription", JOB_DESCRIPTION);
  form.append("resumeId", ID);
  const multipart = await fetch(`${base}/ats/analyze`, { method: "POST", headers: { Authorization: `Bearer ${await freshToken()}` }, body: form });
  const multipartBody = await multipart.json();
  await check("multipart: a repeated jobDescription field -> 400", multipart.status === 400 && multipartBody.message === "jobDescription must be text.", multipartBody.message);

  // Valid shapes still reach the controllers (their own checks and messages are unchanged)
  const login = await send(ROUTES[1], { email: "validation@example.com", password: "wrong-password" });
  await check("a well-formed wrong login -> 401 from the controller", login.status === 401 && login.body.message === "Invalid email or password", login.body.message);
  const preferences = await send(ROUTES.find((route) => route.path === "/account/preferences"), { dateFormat: null });
  await check("preferences dateFormat: null is still accepted (each template's own)", preferences.status === 200, preferences.body.message);
});
