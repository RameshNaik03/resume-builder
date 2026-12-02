// The AI provider layer (services/ai/): Ollama through a local stand-in (helpers/fakeOllama.js),
// so neither Ollama nor a Claude key is needed:
//   - Ollama: a valid answer; invalid JSON, then a retry; the model not pulled; the server down;
//     a timeout; an answer cut off; a request too long for the context window
//   - the fallback chain: Ollama -> Claude -> rules, with notices naming the provider and model
//   - AI_PROVIDERS parsing, the startup health check, and logs that never contain resume content
//   - through the API: an import with Ollama, and one that's cut off (never half a resume saved)
import { test } from "node:test";
import http from "node:http";
import { once } from "node:events";
import { z } from "zod";
import { checker, PDF, readFixture, register, startApi } from "./helpers/api.js";
import { startFakeOllama } from "./helpers/fakeOllama.js";
import { startFakeClaude } from "./helpers/fakeClaude.js";
import { checkAIProviders, generateJSON, generateText, isAIEnabled, rulesNotice, timeLimitMs } from "../services/ai/index.js";
import { configuredProviders, featureTimeoutMs, ollamaSettings, unknownProviders } from "../services/ai/config.js";
import { resetOllamaHealth } from "../services/ai/ollama.js";
import { findEnvWarnings } from "../config/checkEnv.js";
import tailorResume from "../services/jobs/tailorResume.js";
import { analyzeJobWithRules } from "../services/jobs/analyzeJob.js";
import describeDifferences from "../services/jobs/differences.js";

const AI_KEYS = ["AI_PROVIDERS", "OLLAMA_URL", "OLLAMA_MODEL", "OLLAMA_TIMEOUT_MS", "OLLAMA_NUM_CTX", "AI_IMPORT_TIMEOUT_MS", "ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL"];
const clearAIEnv = () => {
  for (const key of AI_KEYS) delete process.env[key];
  resetOllamaHealth();
};

const Schema = z.object({ title: z.string(), skills: z.array(z.string()) });
const VALID = { title: "Backend Engineer", skills: ["Node.js", "Kafka"] };
const request = (overrides = {}) => ({ feature: "tailor", system: "You tailor resumes.", user: "<resume>\nPriya Sharma\n</resume>", schema: Schema, maxTokens: 1000, temperature: 0.2, ...overrides });

// A small resume and job for the tailoring checks
const RESUME = {
  personalInfo: { fullName: "Priya Sharma", headline: "Backend Engineer" },
  summary: "<p>Backend engineer building APIs in Node.js.</p>",
  experience: [{ company: "Harbour Health", role: "Backend Engineer", startDate: "2020", endDate: "Present", bullets: ["Built the appointments API in Node.js", "Moved 14 services to Kafka consumers"] }],
  education: [],
  skills: ["Node.js"],
  projects: [],
  additional: [],
};
const JD = [
  "Senior Backend Engineer",
  "Northbeam is hiring a Senior Backend Engineer to build the APIs behind our payments platform. You will design services, run them in production and work closely with product and design.",
  "Requirements:",
  "- Strong experience building APIs in Node.js",
  "- Experience with Kafka or other event streaming",
  "- Build and run payment APIs used by thousands of customers",
].join("\n");

// Captures console output during fn (and keeps it off the test output)
async function captureLogs(fn) {
  const lines = [];
  const saved = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  for (const level of Object.keys(saved)) console[level] = (...args) => lines.push(args.join(" "));
  try {
    return { result: await fn(), lines };
  } finally {
    Object.assign(console, saved);
  }
}

// A port nothing listens on (for "Ollama isn't running")
async function closedPort() {
  const server = http.createServer().listen(0);
  await once(server, "listening");
  const { port } = server.address();
  server.close();
  await once(server, "close");
  return `http://localhost:${port}`;
}

test("Ollama provider", async (t) => {
  const check = checker(t);
  clearAIEnv();
  t.after(clearAIEnv);

  // ---------- A valid answer ----------
  let fake = await startFakeOllama(() => VALID);
  let { result, lines } = await captureLogs(() => generateJSON(request()));
  const sent = fake.requests[0];
  await check("success -> the parsed object, provider and model", JSON.stringify(result.output) === JSON.stringify(VALID) && result.provider === "ollama" && result.model === "qwen2.5:7b", result);
  await check("  usage from prompt_eval_count and eval_count", result.usage.inputTokens === 120 && result.usage.outputTokens === 45, result.usage);
  await check("  notice names the provider and model", result.notice === "Tailored with Ollama (qwen2.5:7b).", result.notice);
  await check("  /api/chat with stream: false, system + user messages", sent.stream === false && sent.messages[0].role === "system" && sent.messages[1].role === "user" && sent.model === "qwen2.5:7b", sent);
  await check("  the JSON schema is sent as format", sent.format?.type === "object" && sent.format.properties?.skills?.type === "array" && !("$schema" in sent.format), sent.format);
  await check("  temperature, num_predict and num_ctx sent", sent.options.temperature === 0.2 && sent.options.num_predict === 1000 && sent.options.num_ctx === 16384, sent.options);
  await check("  token usage logged per feature", lines.some((line) => line.includes("[ai] tailor: ollama qwen2.5:7b, 120 input + 45 output tokens")), lines);
  fake.close();

  // ---------- Plain text: no format ----------
  fake = await startFakeOllama(() => ({ raw: "Dear Hiring Manager," }));
  ({ result } = await captureLogs(() => generateText(request({ feature: "cover-letter", schema: undefined, temperature: 0.6 }))));
  await check("generateText -> the text, without a format", result.output === "Dear Hiring Manager," && !("format" in fake.requests[0]) && fake.requests[0].options.temperature === 0.6, result);
  fake.close();

  // ---------- Invalid JSON, then a retry ----------
  let calls = 0;
  fake = await startFakeOllama(() => (++calls === 1 ? { raw: "Sure! Here is the JSON: {title: SECRET-RESUME-TEXT" } : VALID));
  ({ result, lines } = await captureLogs(() => generateJSON(request())));
  await check("invalid JSON -> retried once, then used", result.output?.title === "Backend Engineer" && fake.requests.length === 2, { result, requests: fake.requests.length });
  await check("  usage counts both attempts", result.usage.inputTokens === 240 && result.usage.outputTokens === 90, result.usage);
  await check("  the retry is logged", lines.some((line) => line.includes("(2 attempts)")), lines);
  await check("  the bad output never reaches the log", !lines.some((line) => line.includes("SECRET-RESUME-TEXT")), lines);
  fake.close();

  // ---------- Invalid twice (and an answer that's JSON but not the schema) -> rules ----------
  fake = await startFakeOllama(() => ({ raw: "not json at all" }));
  ({ result, lines } = await captureLogs(() => generateJSON(request())));
  await check("invalid twice -> output null (the rules take over)", result.output === null && result.failures[0]?.reason === "invalid_output" && fake.requests.length === 2, result);
  await check("  notice: why, and that the rules did it", result.notice === "Ollama (qwen2.5:7b) gave an answer that couldn't be used, so this was tailored with rules only.", result.notice);
  await check("  the failure is logged with the feature's name", lines.some((line) => line.startsWith("AI tailoring: Ollama (qwen2.5:7b) failed (invalid_output)")), lines);
  fake.close();
  fake = await startFakeOllama(() => ({ title: 42 }));
  ({ result, lines } = await captureLogs(() => generateJSON(request())));
  await check("JSON that doesn't match the schema -> retried, then rules", result.output === null && result.failures[0]?.reason === "invalid_output" && fake.requests.length === 2 && lines.some((line) => /didn't match the schema \(title/.test(line)), lines);
  fake.close();

  // ---------- Cut off at num_predict: never half a result ----------
  fake = await startFakeOllama(() => ({ doneReason: "length", raw: '{"title": "Backend' }));
  ({ result } = await captureLogs(() => generateJSON(request())));
  await check("an answer cut off -> too_long, not used, not retried", result.output === null && result.failures[0]?.reason === "too_long" && fake.requests.length === 1, result);
  fake.close();

  // ---------- Too long for the context window: refused before sending ----------
  fake = await startFakeOllama(() => VALID);
  process.env.OLLAMA_NUM_CTX = "1000";
  ({ result } = await captureLogs(() => generateJSON(request({ user: "x".repeat(6000) }))));
  delete process.env.OLLAMA_NUM_CTX;
  await check("a prompt larger than OLLAMA_NUM_CTX -> too_long, nothing sent (Ollama would cut the system prompt)", result.output === null && result.failures[0]?.reason === "too_long" && fake.requests.length === 0, result);
  fake.close();

  // ---------- The model isn't pulled ----------
  fake = await startFakeOllama(() => ({ status: 404, error: 'model "qwen2.5:7b" not found, try pulling it first' }), { models: ["llama3.2:3b"] });
  ({ result, lines } = await captureLogs(() => checkAIProviders()));
  await check("startup check: model missing -> says so, with the pull command", result.ollama.ok === false && result.ollama.reason === "model_missing" && lines.some((line) => line.includes("run: ollama pull qwen2.5:7b")), lines);
  await check("  then AI is off (rules only)", isAIEnabled() === false);
  await check("  and pages say why", rulesNotice("tailor") === "Ollama (qwen2.5:7b) isn't installed (run: ollama pull qwen2.5:7b), so this was tailored with rules only.", rulesNotice("tailor"));
  resetOllamaHealth(); // Not checked yet: the request itself finds out
  ({ result } = await captureLogs(() => generateJSON(request())));
  await check("a request to a missing model -> model_missing, then AI off", result.output === null && result.failures[0]?.reason === "model_missing" && isAIEnabled() === false, result);
  fake.close();

  // "qwen2.5" is "qwen2.5:latest"
  fake = await startFakeOllama(() => VALID, { model: "qwen2.5", models: ["qwen2.5:latest"] });
  ({ result, lines } = await captureLogs(() => checkAIProviders()));
  await check("startup check: model pulled -> reachable, AI on", result.ollama.ok && isAIEnabled() && lines.some((line) => /Ollama: reachable at .*, model qwen2\.5 is pulled/.test(line)), lines);
  fake.close();

  // ---------- The server is down ----------
  clearAIEnv();
  process.env.AI_PROVIDERS = "ollama";
  process.env.OLLAMA_URL = await closedPort();
  ({ result, lines } = await captureLogs(() => generateJSON(request())));
  await check("server down -> unavailable, rules", result.output === null && result.failures[0]?.reason === "unavailable", result);
  await check("  notice says Ollama isn't running", result.notice === "Ollama (qwen2.5:7b) isn't running, so this was tailored with rules only.", result.notice);
  await check("  then AI is off until it's back", isAIEnabled() === false);
  resetOllamaHealth();
  ({ result, lines } = await captureLogs(() => checkAIProviders()));
  await check("startup check: not reachable -> says so, how to start it, and rules only", result.ollama.reason === "unavailable" && lines.some((line) => /Ollama: not reachable at .*Using rules only/.test(line)) && lines.some((line) => line.includes("ollama serve")), lines);
  clearAIEnv();

  // ---------- A timeout ----------
  // Fake timers: the clock only moves when the test moves it, so this never depends on how fast
  // the machine is. (The stand-in's 3 s answer is on the same fake clock.)
  fake = await startFakeOllama(() => ({ delayMs: 3000, answer: VALID }), { timeoutMs: 1000 });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  let settled = false;
  const slow = captureLogs(() => generateJSON(request())).then((value) => ((settled = true), value));
  await fake.whenRequests(1); // Ollama is working on it
  t.mock.timers.tick(999);
  await new Promise((resolve) => setImmediate(resolve));
  await check("too slow -> still waiting just before OLLAMA_TIMEOUT_MS", settled === false);
  t.mock.timers.tick(1);
  ({ result } = await slow);
  await fake.whenDropped(1); // The request was hung up on, not left running
  t.mock.timers.reset();
  await check("  timed out at OLLAMA_TIMEOUT_MS, without the answer -> rules", result.output === null && result.failures[0]?.reason === "timeout" && fake.answeredLate === 0, { result, answeredLate: fake.answeredLate });
  await check(
    "  a clear notice that the local model is too slow",
    result.notice === "Ollama (qwen2.5:7b) took longer than 1 second (the local model may be too slow on this computer), so this was tailored with rules only.",
    result.notice
  );
  await check("  a timeout doesn't turn AI off (the next request may be quicker)", isAIEnabled() === true);
  fake.close();
});

test("fallback chain: Ollama -> Claude -> rules", async (t) => {
  const check = checker(t);
  clearAIEnv();
  t.after(clearAIEnv);

  // Ollama gives invalid output twice; Claude answers
  const claude = await startFakeClaude(() => VALID);
  let ollama = await startFakeOllama(() => ({ raw: "nope" }), { providers: "ollama,anthropic" });
  let { result } = await captureLogs(() => generateJSON(request()));
  await check("Ollama fails -> Claude's answer is used", result.provider === "anthropic" && result.output?.title === "Backend Engineer" && ollama.requests.length === 2 && claude.requests.length === 1, result);
  await check("  Claude gets the feature's model", claude.requests[0].model === "claude-opus-5-5", claude.requests[0].model);
  await check(
    "  notice names both",
    result.notice === "Tailored with Claude (claude-opus-5-5) instead: Ollama (qwen2.5:7b) gave an answer that couldn't be used.",
    result.notice
  );
  ollama.close();
  claude.close();

  // Ollama times out, Claude errors -> rules, both named
  const failing = await startFakeClaude(() => ({ status: 500, error: "api_error" }));
  ollama = await startFakeOllama(() => ({ delayMs: 3000, answer: VALID }), { providers: "ollama,anthropic", timeoutMs: 1000 });
  ({ result } = await captureLogs(() => generateJSON(request({ feature: "import" }))));
  await check("both fail -> output null, every failure listed", result.output === null && result.failures.map((f) => `${f.provider}:${f.reason}`).join() === "ollama:timeout,anthropic:error", result.failures);
  await check(
    "  notice names both, and that the rules did it",
    result.notice === "Ollama (qwen2.5:7b) took longer than 1 second (the local model may be too slow on this computer); Claude (claude-haiku-5-5) returned an error, so this was imported with the rule-based parser.",
    result.notice
  );
  ollama.close();
  failing.close();

  // Claude first, Ollama second: the order of AI_PROVIDERS decides
  const first = await startFakeClaude(() => VALID);
  ollama = await startFakeOllama(() => VALID, { providers: "anthropic,ollama" });
  ({ result } = await captureLogs(() => generateJSON(request())));
  await check("AI_PROVIDERS order is followed", result.provider === "anthropic" && ollama.requests.length === 0, result.provider);
  ollama.close();
  first.close();

  // Tailoring with Ollama timing out: the rules tailor it, the result says so, nothing half-done
  ollama = await startFakeOllama(() => ({ delayMs: 3000, answer: {} }), { timeoutMs: 1000 });
  ({ result } = await captureLogs(() => tailorResume(RESUME, analyzeJobWithRules(JD), { jobDescription: JD, useAI: true, strength: "strong" })));
  await check("tailoring: Ollama too slow -> tailored by rules", result.tailoredWith === "rules" && result.changes.length > 0, result.tailoredWith);
  await check("  with the notice", /^Ollama \(qwen2\.5:7b\) took longer than 1 second .*so this was tailored with rules only\.$/.test(result.aiNotice), result.aiNotice);
  await check("  and aiStatus failed (AI is on; its answer wasn't used), not off", result.aiStatus === "failed", result.aiStatus);
  ollama.close();
});

test("AI_PROVIDERS settings", async (t) => {
  const check = checker(t);
  await check("not set, no key -> rules only", configuredProviders({}).length === 0);
  await check("not set, Claude key -> anthropic (as before providers)", configuredProviders({ ANTHROPIC_API_KEY: "k" }).join() === "anthropic");
  await check('"off" -> rules only, even with a key', configuredProviders({ AI_PROVIDERS: "off", ANTHROPIC_API_KEY: "k" }).length === 0);
  await check("empty -> rules only, even with a key", configuredProviders({ AI_PROVIDERS: "", ANTHROPIC_API_KEY: "k" }).length === 0);
  await check("an ordered list, spaces and case ignored", configuredProviders({ AI_PROVIDERS: " Ollama , anthropic " }).join() === "ollama,anthropic");
  await check("unknown names left out, and warned about", configuredProviders({ AI_PROVIDERS: "ollama,gpt" }).join() === "ollama" && unknownProviders({ AI_PROVIDERS: "ollama,gpt" }).join() === "gpt" && findEnvWarnings({ AI_PROVIDERS: "ollama,gpt" }).some((w) => w.includes("unknown providers (gpt)")));
  await check("default timeout: 10 minutes (a 7B model on a laptop CPU writes ~5 tokens a second)", ollamaSettings({}).timeoutMs === 600_000, ollamaSettings({}).timeoutMs);
  await check("anthropic without a key -> a warning", findEnvWarnings({ AI_PROVIDERS: "anthropic" }).some((w) => w.includes("ANTHROPIC_API_KEY is empty")));

  clearAIEnv();
  t.after(clearAIEnv);
  process.env.AI_PROVIDERS = "off";
  await check("off -> isAIEnabled false, and no notice (the pages already say AI is off)", isAIEnabled() === false && rulesNotice("tailor") === null);
});

test("import with Ollama: notices, and never half a resume", async (t) => {
  const base = await startApi(t, "ai_providers");
  const check = checker(t);
  t.after(clearAIEnv);
  const token = await register(base, "ollama@example.com");
  const upload = async () => {
    const form = new FormData();
    form.append("file", new Blob([readFixture("Priya_Sharma-Resume.pdf")], { type: PDF }), "Priya_Sharma-Resume.pdf");
    const res = await fetch(`${base}/resumes/import`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
    return { status: res.status, body: await res.json() };
  };
  const count = async () => (await (await fetch(`${base}/resumes`, { headers: { Authorization: `Bearer ${token}` } })).json()).length;

  const parsed = {
    personalInfo: { fullName: "Priya Sharma", headline: "Senior Frontend Engineer", email: "", phone: "", location: "", linkedin: "", github: "" },
    summary: "Frontend engineer.",
    experience: [{ company: "Acme", role: "Engineer", subtitle: "", startDate: "2020", endDate: "Present", bullets: ["Built things"] }],
    education: [],
    skills: ["React"],
    projects: [],
    additional: [],
  };
  let fake = await startFakeOllama(() => parsed);
  let r = (await captureLogs(upload)).result;
  await check("Ollama parses the import", r.status === 201 && r.body.parsedWith === "ai" && r.body.resume.experience[0].company === "Acme", r.body);
  await check("  notice: Imported with Ollama (qwen2.5:7b).", r.body.aiNotice === "Imported with Ollama (qwen2.5:7b).", r.body.aiNotice);
  await check("  extraction runs at a low temperature", fake.requests[0].options.temperature <= 0.2, fake.requests[0].options);
  fake.close();

  const before = await count();
  fake = await startFakeOllama(() => ({ doneReason: "length", raw: '{"personalInfo": {"fullName": "Pri' }));
  r = (await captureLogs(upload)).result;
  await check("an answer cut off -> 422, too long", r.status === 422 && /too long to import/.test(r.body.message), r.body);
  await check("  nothing saved", (await count()) === before);
  fake.close();

  fake = await startFakeOllama(() => ({ raw: "garbage" }));
  r = (await captureLogs(upload)).result;
  await check("invalid output twice -> the rule-based parser, with a notice", r.status === 201 && r.body.parsedWith === "rules" && r.body.aiNotice === "Ollama (qwen2.5:7b) gave an answer that couldn't be used, so this was imported with the rule-based parser.", r.body.aiNotice);
  fake.close();
});

// The bug: on a CPU-only laptop Ollama took longer than the timeout, the rules tailored the copy,
// and the match report said "AI is off" although AI_PROVIDERS=ollama and Ollama was healthy.
// A failed AI run is now reported as failed (with the notice), and "Replace" retries with AI.
test("tailoring through the API: Ollama too slow is not 'AI is off'", async (t) => {
  const base = await startApi(t, "ai_tailor_slow");
  const check = checker(t);
  t.after(clearAIEnv);
  const token = await register(base, "slow@example.com");
  const call = async (method, path, body) => {
    const res = await fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const resume = (await call("POST", "/resumes", { ...RESUME, title: "Base" })).body;
  const job = { description: JD, analysis: analyzeJobWithRules(JD) };

  let slow = true;
  const fake = await startFakeOllama(
    (request) =>
      slow
        ? { delayMs: 3000, answer: {} }
        : {
            headline: "Backend Engineer",
            summary: "Backend engineer building APIs in Node.js.",
            bullets: [{ id: request.messages[1].content.match(/- id: (\S+)\n  rewrite: yes/)?.[1] ?? "none", after: "Built the appointments API in Node.js", reason: "Leads with Node.js" }],
          },
    { timeoutMs: 1000 }
  );
  t.after(() => fake.close());

  let r = (await captureLogs(() => call("POST", "/jobs/tailor", { resumeId: resume._id, job, strength: "strong" }))).result;
  await check("too slow -> still tailored (by rules)", r.status === 201 && r.body.tailoredWith === "rules", r.body);
  await check("  AI is still on", r.body.aiEnabled === true);
  await check("  aiStatus failed, with the timeout notice", r.body.tailoring.aiStatus === "failed" && /took longer than 1 second/.test(r.body.tailoring.aiNotice), r.body.tailoring);
  const saved = (await call("GET", `/jobs/${r.body.jobId}`)).body;
  await check("  the saved job says the same (the match report reads it)", saved.aiEnabled === true && saved.tailoring.aiStatus === "failed" && /took longer than/.test(saved.tailoring.aiNotice), saved.tailoring);

  slow = false;
  r = (await captureLogs(() => call("POST", "/jobs/tailor", { resumeId: resume._id, job, strength: "strong", replaceJobId: r.body.jobId }))).result;
  await check("Replace the existing version -> tailored with AI this time", r.status === 200 && r.body.replaced && r.body.tailoredWith === "rules+ai" && r.body.tailoring.aiStatus === "used" && r.body.tailoring.aiNotice === "Tailored with Ollama (qwen2.5:7b).", r.body.tailoring);
  const replaced = (await call("GET", `/jobs/${r.body.jobId}`)).body.tailoring;
  await check("  the saved job has the new run, not the old notes", replaced.tailoredWith === "rules+ai" && replaced.aiStatus === "used", replaced);

  // "How this version differs" doesn't say "AI is off" either
  const reasons = (aiStatus) => describeDifferences([], RESUME, RESUME, { aiUsed: false, aiStatus }).reasons.join(" ");
  await check("differences: a failed run says the AI's answer couldn't be used", /couldn't be used/.test(reasons("failed")) && !/AI is off/.test(reasons("failed")), reasons("failed"));
  await check("  only an off run says AI is off", /AI is off/.test(reasons("off")), reasons("off"));
});

// The lines of a streamed (application/x-ndjson) response, as objects, as they arrive
async function* streamedEvents(res) {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let end;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      if (line.trim()) yield JSON.parse(line);
    }
  }
}

// On a CPU-only laptop an AI import took minutes while the upload just spun. Imports now have
// their own short limit (AI_IMPORT_TIMEOUT_MS), stream their progress, and the AI step can be
// skipped ("Use quick import instead").
test("import: its own short timeout, progress steps, and quick import", async (t) => {
  const base = await startApi(t, "ai_import_quick");
  const check = checker(t);
  t.after(clearAIEnv);
  const token = await register(base, "quick@example.com");
  const other = await register(base, "someone-else@example.com");
  const auth = (who = token) => ({ Authorization: `Bearer ${who}` });
  const form = (fixture = "Priya_Sharma-Resume.pdf", type = PDF) => {
    const data = new FormData();
    data.append("file", new Blob([readFixture(fixture)], { type }), fixture);
    return data;
  };
  const upload = async () => {
    const res = await fetch(`${base}/resumes/import`, { method: "POST", headers: auth(), body: form() });
    return { status: res.status, body: await res.json() };
  };
  const quick = (importId, who = token) => fetch(`${base}/resumes/import/${importId}/quick`, { method: "POST", headers: auth(who) }).then((res) => res.status);
  const count = async () => (await (await fetch(`${base}/resumes`, { headers: auth() })).json()).length;
  const imported = {
    personalInfo: { fullName: "Priya Sharma", headline: "", email: "", phone: "", location: "", linkedin: "", github: "" },
    summary: "",
    experience: [],
    education: [],
    skills: [],
    projects: [],
    additional: [],
  };

  // ---------- The import's own timeout ----------
  await check("import limit: 60 seconds by default", featureTimeoutMs("import", {}) === 60_000, featureTimeoutMs("import", {}));
  let fake = await startFakeOllama(() => ({ delayMs: 5000, answer: imported }), { timeoutMs: 600_000 });
  process.env.AI_IMPORT_TIMEOUT_MS = "500";
  await check(
    "  the import gets AI_IMPORT_TIMEOUT_MS; tailoring and cover letters keep OLLAMA_TIMEOUT_MS",
    timeLimitMs("import", "ollama") === 500 && timeLimitMs("tailor", "ollama") === 600_000 && timeLimitMs("cover-letter", "ollama") === 600_000
  );
  let r = (await captureLogs(upload)).result;
  await fake.whenDropped(1); // Ollama's request was hung up on, not left running
  // Ollama's answer (due after 5 s) was never waited for: the import finished without it
  await check("Ollama slower than the import limit -> the rule-based parser, without waiting for Ollama", r.status === 201 && r.body.parsedWith === "rules" && fake.answeredLate === 0, { status: r.status, parsedWith: r.body.parsedWith, answeredLate: fake.answeredLate });
  await check("  aiStatus failed (AI is on; it ran out of time)", r.body.aiStatus === "failed", r.body.aiStatus);
  await check(
    "  the notice gives the import's limit",
    r.body.aiNotice === "Ollama (qwen2.5:7b) took longer than 1 second (the local model may be too slow on this computer), so this was imported with the rule-based parser.",
    r.body.aiNotice
  );
  fake.close();

  fake = await startFakeOllama(() => ({ delayMs: 1000, answer: VALID }), { timeoutMs: 600_000 });
  const { result } = await captureLogs(() => generateJSON(request()));
  await check("  tailoring with the same settings still waits longer than the import limit", result.provider === "ollama" && result.output?.title === "Backend Engineer" && fake.answeredLate === 1, result.failures);
  fake.close();
  delete process.env.AI_IMPORT_TIMEOUT_MS;

  // ---------- Progress steps, then "Use quick import instead" ----------
  fake = await startFakeOllama(() => ({ delayMs: 30_000, answer: imported }));
  const res = await fetch(`${base}/resumes/import`, { method: "POST", headers: { ...auth(), Accept: "application/x-ndjson" }, body: form() });
  await check("streamed: 200, application/x-ndjson", res.status === 200 && res.headers.get("content-type").startsWith("application/x-ndjson"), res.headers.get("content-type"));
  const events = [];
  const quickStatuses = [];
  await captureLogs(async () => {
    for await (const event of streamedEvents(res)) {
      events.push(event);
      if (event.step === "ai") {
        await fake.whenRequests(1); // Ollama is working on it
        quickStatuses.push(await quick(event.importId, other)); // Someone else's import
        quickStatuses.push(await quick(event.importId));
      }
    }
  });
  const steps = events.filter((event) => event.type === "step").map((event) => event.step);
  const done = events.at(-1);
  await check("steps in order: extracting, ai, rules, saving", steps.join() === "extracting,ai,rules,saving", steps);
  await check("  the first step says an AI will read the sections", events[0].step === "extracting" && events[0].ai === true, events[0]);
  await check("  the ai step carries the id to skip it", typeof events.find((event) => event.step === "ai")?.importId === "string");
  await check("quick import: someone else's import -> 404; your own -> 200", quickStatuses.join() === "404,200", quickStatuses);
  await check("  done: 201 with the resume, read by the rule-based parser", done.type === "done" && done.status === 201 && done.body.parsedWith === "rules" && done.body.resume?._id, done);
  await fake.whenDropped(1); // Ollama's request was hung up on (it stops working on it)
  await check("  at once, without Ollama's answer (due after 30 seconds)", fake.answeredLate === 0, fake.answeredLate);
  await check("  aiStatus skipped", done.body.aiStatus === "skipped", done.body.aiStatus);
  await check("  the notice says AI was skipped", done.body.aiNotice === "Ollama (qwen2.5:7b) was skipped at your request, so this was imported with the rule-based parser.", done.body.aiNotice);
  await check("  too late to skip once it's finished -> 404", (await quick(events.find((event) => event.step === "ai").importId)) === 404);

  // ---------- The page closed during the AI step: stopped, nothing saved ----------
  const before = await count();
  const leave = new AbortController();
  const left = await fetch(`${base}/resumes/import`, { method: "POST", headers: { ...auth(), Accept: "application/x-ndjson" }, body: form(), signal: leave.signal });
  let importId;
  const asked = fake.requests.length;
  await captureLogs(async () => {
    try {
      for await (const event of streamedEvents(left)) {
        if (event.step === "ai") {
          importId = event.importId;
          await fake.whenRequests(asked + 1); // Ollama is working on it
          leave.abort();
        }
      }
    } catch {
      // The abort ends the stream
    }
    await fake.whenDropped(2); // The server hung up on Ollama when the page went away
    // Finished once its id is gone (404). (Asking to skip now changes nothing: it's stopped.)
    while ((await quick(importId)) !== 404);
  });
  await check("page closed during the AI step -> Ollama's request dropped, never answered", fake.dropped === 2 && fake.answeredLate === 0, fake.dropped);
  await check("  and nothing saved", (await count()) === before);
  fake.close();

  // ---------- Errors arrive in the stream too ----------
  const badEvents = [];
  await captureLogs(async () => {
    const bad = await fetch(`${base}/resumes/import`, { method: "POST", headers: { ...auth(), Accept: "application/x-ndjson" }, body: form("fake.pdf") }); // A text file named .pdf
    for await (const event of streamedEvents(bad)) badEvents.push(event);
  });
  await check("a file that can't be read -> an error event with its status and message", badEvents.at(-1)?.type === "error" && badEvents.at(-1).status === 415 && badEvents.at(-1).message, badEvents.at(-1));
});

test("Ollama back after an outage: the next request uses it", async (t) => {
  const check = checker(t);
  clearAIEnv();
  t.after(clearAIEnv);

  // A fake clock (Date only: the requests below still use real sockets and timers), so "a minute
  // later" is exactly that, however fast the machine is
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });

  // Ollama on a port, then stopped: a request finds it down, and AI switches off for a while
  const first = await startFakeOllama(() => VALID);
  const port = new URL(first.url).port;
  first.close();
  process.env.AI_PROVIDERS = "ollama";
  process.env.OLLAMA_URL = `http://localhost:${port}`;
  let { result } = await captureLogs(() => generateJSON(request()));
  await check("down -> unavailable, AI off for now", result.failures[0]?.reason === "unavailable" && isAIEnabled() === false, result.failures);

  // Started again on the same port. Once the wait is over (a minute), the next request tries
  // Ollama itself instead of waiting for a background check
  const again = http
    .createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(req.url === "/api/tags" ? { models: [{ name: "qwen2.5:7b" }] } : { model: "qwen2.5:7b", message: { role: "assistant", content: JSON.stringify(VALID) }, done: true, done_reason: "stop", prompt_eval_count: 1, eval_count: 1 }));
      });
    })
    .listen(Number(port));
  await once(again, "listening");
  t.after(() => again.close());
  t.mock.timers.tick(59_999);
  await check("  still off just before a minute has passed", isAIEnabled() === false);
  t.mock.timers.tick(1);
  await check("after the wait -> AI on again at once", isAIEnabled() === true);
  ({ result } = await captureLogs(() => generateJSON(request())));
  await check("  and the request uses Ollama", result.provider === "ollama" && result.output?.title === "Backend Engineer", result);
});
