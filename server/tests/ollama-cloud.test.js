// Ollama Cloud (OLLAMA_URL=https://ollama.com + OLLAMA_API_KEY) and the daily AI limit, against a
// local stand-in for Ollama (helpers/fakeOllama.js; `cloud: true` makes the app treat it as
// Ollama Cloud):
//   - "Authorization: Bearer <key>" only when OLLAMA_API_KEY is set, on /api/chat and /api/tags
//   - the cloud gets no "format": the schema and "Reply with JSON only" are in the system prompt,
//     and the JSON is taken out of the reply, validated, retried once, then the rules
//   - local Ollama keeps "format" (with or without a key)
//   - 401, 429 and 5xx (also a non-JSON error page): the rules, with a clear notice; Ollama is
//     then skipped for a minute; the key never reaches a log, a notice or a startup message
//   - the startup check: Ollama Cloud without OLLAMA_API_KEY stops the server
//   - AI_DAILY_LIMIT_PER_USER through the API: per user (a JSON route) and per logged-out
//     visitor (a file upload), counted once per request, with its notice
//
// Run: node --test tests/ollama-cloud.test.js (in server/; part of npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { PDF, readFixture, register, startApi } from "./helpers/api.js";
import { startFakeOllama } from "./helpers/fakeOllama.js";
import { checkAIProviders, generateJSON } from "../services/ai/index.js";
import { isOllamaCloudUrl, ollamaSettings } from "../services/ai/config.js";
import { extractJSON, resetOllamaHealth } from "../services/ai/ollama.js";
import { findEnvProblems, findEnvWarnings } from "../config/checkEnv.js";

const KEY = "ollama-test-key-SECRET-1234567890";
const MODEL = "gpt-oss:120b";
const Schema = z.object({ title: z.string(), skills: z.array(z.string()) });
const VALID = { title: "Backend Engineer", skills: ["Node.js", "Kafka"] };
const request = (overrides = {}) => ({ feature: "tailor", system: "You tailor resumes.", user: "<resume>\nPriya Sharma\n</resume>", schema: Schema, maxTokens: 1000, temperature: 0.2, ...overrides });

const AI_KEYS = ["AI_PROVIDERS", "OLLAMA_URL", "OLLAMA_MODEL", "OLLAMA_TIMEOUT_MS", "OLLAMA_NUM_CTX", "OLLAMA_API_KEY", "OLLAMA_CLOUD", "AI_DAILY_LIMIT_PER_USER", "ANTHROPIC_API_KEY"];
const clearAIEnv = () => {
  for (const key of AI_KEYS) delete process.env[key];
  resetOllamaHealth();
};

// Every console line written during fn (kept off the test output)
const allLogs = [];
async function quietly(fn) {
  const saved = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  for (const level of Object.keys(saved)) console[level] = (...args) => allLogs.push(args.join(" "));
  try {
    return await fn();
  } finally {
    Object.assign(console, saved);
  }
}

// A fake Ollama for one subtest, closed when it ends
async function fakeFor(t, respond, options) {
  const fake = await startFakeOllama(respond, { model: MODEL, ...options });
  t.after(() => fake.close());
  return fake;
}

test("Ollama Cloud provider", async (t) => {
  clearAIEnv();
  t.after(clearAIEnv);

  await t.test("cloud URLs are recognised; the key is read but never part of the health key", () => {
    assert.equal(isOllamaCloudUrl("https://ollama.com"), true);
    assert.equal(isOllamaCloudUrl("https://api.ollama.com/"), true);
    assert.equal(isOllamaCloudUrl("http://localhost:11434"), false);
    assert.equal(isOllamaCloudUrl("https://notollama.com"), false);
    assert.equal(isOllamaCloudUrl("not a url"), false);
    const settings = ollamaSettings({ OLLAMA_URL: "https://ollama.com/", OLLAMA_API_KEY: ` ${KEY} ` });
    assert.deepEqual([settings.url, settings.cloud, settings.apiKey], ["https://ollama.com", true, KEY]);
    assert.equal(ollamaSettings({ OLLAMA_URL: "https://ollama.com", OLLAMA_CLOUD: "false" }).cloud, false, "OLLAMA_CLOUD overrides");
  });

  await t.test("local, no key: no Authorization header, the schema as format", async (t) => {
    const fake = await fakeFor(t, () => VALID);
    await quietly(() => checkAIProviders());
    const result = await quietly(() => generateJSON(request()));
    assert.deepEqual(result.output, VALID);
    assert.equal(fake.headers[0].authorization, undefined, "no header on /api/chat");
    assert.equal(fake.tagsHeaders[0].authorization, undefined, "no header on /api/tags");
    assert.equal(fake.requests[0].format?.type, "object");
    assert.equal(fake.requests[0].messages[0].content, "You tailor resumes.", "the system prompt as given");
    assert.equal(result.notice, `Tailored with Ollama (${MODEL}).`);
  });

  await t.test("local with a key: the bearer header, and still format", async (t) => {
    const fake = await fakeFor(t, () => VALID, { apiKey: KEY });
    await quietly(() => checkAIProviders());
    await quietly(() => generateJSON(request()));
    assert.equal(fake.headers[0].authorization, `Bearer ${KEY}`);
    assert.equal(fake.tagsHeaders[0].authorization, `Bearer ${KEY}`);
    assert.equal(fake.requests[0].format?.type, "object");
  });

  await t.test("cloud: the bearer header, no format, the schema in the system prompt", async (t) => {
    const fake = await fakeFor(t, () => ({ raw: `Here is the JSON:\n\`\`\`json\n${JSON.stringify(VALID)}\n\`\`\`` }), { apiKey: KEY, cloud: true });
    const result = await quietly(() => generateJSON(request()));
    const sent = fake.requests[0];
    assert.deepEqual(result.output, VALID, "the JSON is taken out of the fence and validated");
    assert.equal(result.notice, `Tailored with Ollama Cloud (${MODEL}).`);
    assert.equal(fake.headers[0].authorization, `Bearer ${KEY}`);
    assert.ok(!("format" in sent), "no format for the cloud");
    const system = sent.messages[0].content;
    assert.ok(system.startsWith("You tailor resumes.\n\n"), "the feature's own prompt first");
    assert.match(system, /Reply with JSON only/);
    const schema = JSON.parse(/<json_schema>\n(.*)\n<\/json_schema>/.exec(system)[1]);
    assert.equal(schema.type, "object");
    assert.deepEqual(Object.keys(schema.properties), ["title", "skills"]);
    assert.equal(sent.messages[1].content, "<resume>\nPriya Sharma\n</resume>", "the user prompt unchanged");
  });

  await t.test("cloud: no JSON, then valid -> retried once and used", async (t) => {
    let calls = 0;
    const fake = await fakeFor(t, () => (++calls === 1 ? { raw: "I can't format that, sorry. SECRET-RESUME-TEXT" } : { raw: `Sure. ${JSON.stringify(VALID)} Hope this helps.` }), { apiKey: KEY, cloud: true });
    const result = await quietly(() => generateJSON(request()));
    assert.deepEqual(result.output, VALID);
    assert.equal(fake.requests.length, 2);
    assert.ok(!allLogs.some((line) => line.includes("SECRET-RESUME-TEXT")), "the model's output never reaches the log");
  });

  await t.test("cloud: JSON that doesn't match the schema twice -> the rules", async (t) => {
    const fake = await fakeFor(t, () => ({ raw: '{"title": 42}' }), { apiKey: KEY, cloud: true });
    const result = await quietly(() => generateJSON(request()));
    assert.equal(result.output, null);
    assert.equal(fake.requests.length, 2);
    assert.equal(result.notice, `Ollama Cloud (${MODEL}) gave an answer that couldn't be used, so this was tailored with rules only.`);
  });

  await t.test("extractJSON: the whole reply, a fence, or text around one object", () => {
    assert.deepEqual(extractJSON(' {"a":1} '), { a: 1 });
    assert.deepEqual(extractJSON('```json\n{"a":1}\n```'), { a: 1 });
    assert.deepEqual(extractJSON('```\n{"a":1}\n```'), { a: 1 });
    assert.deepEqual(extractJSON('The answer: {"a":{"b":[1,2]}}. Done.'), { a: { b: [1, 2] } });
    assert.throws(() => extractJSON("no json here"), SyntaxError);
    assert.throws(() => extractJSON("{title: unquoted}"), SyntaxError);
  });

  // ---------- HTTP errors: the rules, a clear notice, skipped for a minute ----------
  const errorCases = [
    { name: "401: a wrong key", reply: { status: 401, error: "unauthorized" }, reason: "auth", notice: `Ollama Cloud (${MODEL}) rejected the API key, so this was tailored with rules only.` },
    { name: "403 counts as a wrong key", reply: { status: 403, error: "forbidden" }, reason: "auth", notice: `Ollama Cloud (${MODEL}) rejected the API key, so this was tailored with rules only.` },
    {
      name: "429: the usage limit",
      reply: { status: 429, error: "you have reached your weekly usage limit" },
      reason: "rate_limit",
      notice: "Ollama Cloud's free limit is reached, so this was tailored with rules only. Try again later.",
    },
    { name: "500: a server error", reply: { status: 500, error: "internal error" }, reason: "server_error", notice: `Ollama Cloud (${MODEL}) had a problem on its side, so this was tailored with rules only. Try again later.` },
    {
      name: "502 with an HTML page (not JSON)",
      reply: { status: 502, html: "<html><body>Bad gateway</body></html>" },
      reason: "server_error",
      notice: `Ollama Cloud (${MODEL}) had a problem on its side, so this was tailored with rules only. Try again later.`,
    },
  ];
  for (const { name, reply, reason, notice } of errorCases) {
    await t.test(name, async (t) => {
      const fake = await fakeFor(t, () => reply, { apiKey: KEY, cloud: true });
      const result = await quietly(() => generateJSON(request()));
      assert.equal(result.output, null, "never a result");
      assert.equal(result.failures[0]?.reason, reason);
      assert.equal(result.notice, notice);
      assert.equal(fake.requests.length, 1, "not retried: an HTTP error isn't a bad answer");

      // Within the minute after, Ollama is skipped (no request) and the notice still says why
      const again = await quietly(() => generateJSON(request()));
      assert.equal(fake.requests.length, 1, "skipped for a minute");
      assert.equal(again.output, null);
      assert.equal(again.notice, notice);
    });
  }

  await t.test("a missing cloud model says so (not 'ollama pull')", async (t) => {
    await fakeFor(t, () => ({ status: 404, error: `model "${MODEL}" not found` }), { apiKey: KEY, cloud: true });
    const result = await quietly(() => generateJSON(request()));
    assert.equal(result.notice, `Ollama Cloud (${MODEL}) isn't offered by Ollama Cloud, so this was tailored with rules only.`);
  });

  await t.test("startup: says Ollama Cloud and that a key is set, never the key", async (t) => {
    await fakeFor(t, () => VALID, { apiKey: KEY, cloud: true });
    process.env.AI_DAILY_LIMIT_PER_USER = "10";
    const before = allLogs.length;
    await quietly(() => checkAIProviders());
    const lines = allLogs.slice(before);
    assert.ok(lines.some((line) => line.startsWith(`Ollama Cloud: reachable at `) && line.includes(`model ${MODEL} is available, API key set`)), lines.join("\n"));
    assert.ok(lines.some((line) => line.includes("at most 10 AI requests per user per day")), lines.join("\n"));
    delete process.env.AI_DAILY_LIMIT_PER_USER;
  });

  await t.test("startup settings: Ollama Cloud needs OLLAMA_API_KEY; a warning without a daily limit", () => {
    const base = { MONGO_URI: "mongodb://x", JWT_SECRET: "x".repeat(40), CLIENT_URL: "https://app.example.com", AI_PROVIDERS: "ollama", OLLAMA_URL: "https://ollama.com" };
    const problems = findEnvProblems(base);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^OLLAMA_API_KEY is missing: OLLAMA_URL \(https:\/\/ollama\.com\) is Ollama Cloud/);
    assert.deepEqual(findEnvProblems({ ...base, OLLAMA_API_KEY: KEY }), [], "with a key: fine");
    assert.deepEqual(findEnvProblems({ ...base, OLLAMA_URL: "http://localhost:11434" }), [], "local Ollama needs no key");
    assert.deepEqual(findEnvProblems({ ...base, AI_PROVIDERS: "off" }), [], "not used: no problem");
    const warnings = findEnvWarnings({ ...base, OLLAMA_API_KEY: KEY });
    assert.ok(warnings.some((warning) => warning.startsWith("Ollama Cloud is used without AI_DAILY_LIMIT_PER_USER")), warnings);
    assert.ok(!findEnvWarnings({ ...base, OLLAMA_API_KEY: KEY, AI_DAILY_LIMIT_PER_USER: "10" }).some((warning) => warning.includes("AI_DAILY_LIMIT_PER_USER")));
    assert.ok(![...problems, ...warnings].some((text) => text.includes(KEY)), "never the key");
  });

  await t.test("the key never reached a log line", () => {
    assert.ok(allLogs.length > 0);
    assert.ok(!allLogs.some((line) => line.includes(KEY)), allLogs.find((line) => line.includes(KEY)));
  });
});

test("AI_DAILY_LIMIT_PER_USER through the API", async (t) => {
  const base = await startApi(t, "ai_daily_limit");
  clearAIEnv();
  t.after(clearAIEnv);
  // Answers that are never valid: each request still counts, and the rules do the work
  const fake = await startFakeOllama(() => ({ raw: "not json" }), { model: MODEL, apiKey: KEY, cloud: true });
  t.after(() => fake.close());
  process.env.AI_DAILY_LIMIT_PER_USER = "2";

  const post = async (url, token, body) => {
    const res = await fetch(`${base}${url}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const JOB = [
    "Senior Backend Engineer",
    "Northbeam is hiring a Senior Backend Engineer to build the APIs behind our payments platform. You will design services, run them in production and work closely with product and design.",
    "Requirements:",
    "- Strong experience building APIs in Node.js",
    "- Experience with Kafka or other event streaming",
  ].join("\n");
  const analyzeJob = (token) => post("/jobs/analyze", token, { jobDescription: JOB });

  await t.test("a user: two AI requests, then the rules with a notice", async () => {
    const token = await register(base, "limited@example.com");
    for (let i = 1; i <= 2; i++) {
      const r = await quietly(() => analyzeJob(token));
      assert.equal(r.status, 200);
      assert.doesNotMatch(r.body.analysis.aiNotice ?? "", /today's/, `request ${i} still uses AI`);
    }
    assert.equal(fake.requests.length, 4, "2 requests x 2 attempts each (the retry counts once)");
    const third = await quietly(() => analyzeJob(token));
    assert.equal(third.status, 200, "never an error");
    assert.ok(third.body.analysis.mustHave.length > 0 || third.body.analysis.title, "the rules' analysis");
    assert.equal(third.body.analysis.aiNotice, "You've used today's 2 AI requests, so this was read with rules only. AI is available again tomorrow.");
    assert.equal(fake.requests.length, 4, "Ollama isn't asked any more");
  });

  await t.test("another user has their own limit", async () => {
    const token = await register(base, "other@example.com");
    const r = await quietly(() => analyzeJob(token));
    assert.doesNotMatch(r.body.analysis.aiNotice ?? "", /today's/);
    assert.equal(fake.requests.length, 6);
  });

  await t.test("a logged-out visitor (ATS checker upload): counted by visitor, through the upload", async () => {
    process.env.AI_DAILY_LIMIT_PER_USER = "1";
    const upload = async () => {
      const form = new FormData();
      form.append("file", new Blob([readFixture("clean.pdf")], { type: PDF }), "clean.pdf");
      const res = await fetch(`${base}/ats/analyze`, { method: "POST", body: form });
      return { status: res.status, body: await res.json() };
    };
    const before = fake.requests.length;
    const first = await quietly(upload);
    assert.equal(first.status, 200);
    assert.equal(fake.requests.length, before + 2, "the first one asks Ollama");
    const second = await quietly(upload);
    assert.equal(second.status, 200);
    assert.equal(second.body.aiNotice, "You've used today's 1 AI request, so this was checked with rules only. AI is available again tomorrow.");
    assert.equal(fake.requests.length, before + 2, "the second doesn't");
  });
});
