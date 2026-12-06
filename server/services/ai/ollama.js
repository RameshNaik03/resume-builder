import http from "node:http";
import https from "node:https";
import { z } from "zod";
import { AIProviderError } from "./errors.js";

// Ollama (https://ollama.com): a model running on this computer, or Ollama Cloud
// (OLLAMA_URL=https://ollama.com with OLLAMA_API_KEY). One request per call to /api/chat with
// stream: false. With OLLAMA_API_KEY set, every request sends "Authorization: Bearer <key>".
//
// JSON: local Ollama gets the schema in "format" (it then constrains the output to it). Ollama
// Cloud doesn't support structured outputs ("Cloud models currently do not support structured
// outputs", docs.ollama.com/cloud), so there the schema goes in the system prompt with "Reply
// with JSON only", and the JSON object is taken out of the reply (a ```json fence or text around
// it is ignored). Either way the reply is validated against the schema, retried once if it isn't
// valid, and otherwise reported as invalid_output so the layer moves on to the next provider.
//
// HTTP errors get their own reasons: 401/403 "auth" (a wrong key), 429 "rate_limit" (Ollama
// Cloud's usage limit), 5xx "server_error". After any of these (and when it's unreachable) Ollama
// is skipped for a minute, then tried again.

const HEALTH_TIMEOUT_MS = 3000;
const RECHECK_AFTER_MS = 60_000; // A failed health check is tried again after a minute
const MIN_ANSWER_TOKENS = 512;

// The last health check, per URL and model: { key, ok, reason, message, checkedAt }
let health = null;
let checking = null;

const keyOf = ({ url, model }) => `${url}|${model}`;
// "qwen2.5" is the same model as "qwen2.5:latest"
const withTag = (name) => (name.includes(":") ? name : `${name}:latest`);

// "Authorization: Bearer <key>" when OLLAMA_API_KEY is set (never logged)
const authHeaders = (settings) => (settings.apiKey ? { authorization: `Bearer ${settings.apiKey}` } : {});

// The reason for an HTTP error status, or null for one that isn't special
export function reasonForStatus(status) {
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "rate_limit";
  if (status >= 500) return "server_error";
  return null;
}

// What a failed status means, for the log (never the key)
const STATUS_TEXT = {
  auth: (settings) => (settings.apiKey ? "rejected the API key (check OLLAMA_API_KEY)" : "needs an API key (set OLLAMA_API_KEY)"),
  rate_limit: () => "usage limit reached (HTTP 429)",
  server_error: () => "had a server error",
};

// Asks /api/tags whether Ollama answers and has the model.
// Returns { ok, reason?, message, models }; reason: "unavailable" | "model_missing" | "auth" |
// "rate_limit" | "server_error"
export async function checkOllama(settings) {
  let models;
  try {
    const response = await fetch(`${settings.url}/api/tags`, { headers: authHeaders(settings), signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
    const reason = reasonForStatus(response.status);
    if (reason) {
      const result = { ok: false, reason, message: `${STATUS_TEXT[reason](settings)} at ${settings.url} (HTTP ${response.status})`, models: [] };
      remember(settings, result);
      return result;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    models = (data.models ?? []).map((entry) => entry.name ?? entry.model).filter(Boolean);
  } catch (error) {
    const why = error.cause?.code ?? (error.name === "TimeoutError" ? "no answer" : error.message);
    const result = { ok: false, reason: "unavailable", message: `not reachable at ${settings.url} (${why})`, models: [] };
    remember(settings, result);
    return result;
  }
  const pulled = models.some((name) => withTag(name) === withTag(settings.model));
  let result;
  if (pulled) result = { ok: true, message: `reachable at ${settings.url}, model ${settings.model} is ${settings.cloud ? "available" : "pulled"}`, models };
  else if (settings.cloud) result = { ok: false, reason: "model_missing", message: `model ${settings.model} isn't offered by Ollama Cloud (see https://ollama.com/search?c=cloud)`, models };
  else result = { ok: false, reason: "model_missing", message: `model ${settings.model} isn't pulled (run: ollama pull ${settings.model})`, models };
  remember(settings, result);
  return result;
}

function remember(settings, result) {
  health = { key: keyOf(settings), ok: result.ok, reason: result.reason, message: result.message, checkedAt: Date.now() };
}

// Whether Ollama may be used now, without waiting: true when it's healthy or not checked yet.
// After a failure it's false for a minute (requests go straight to the next provider or the
// rules instead of waiting on a server that's down). After that it's true again, so the next
// request tries Ollama itself (starting Ollama, or pulling the model, works at once, without
// restarting the server), and a health check runs in the background too.
export function ollamaUsable(settings) {
  if (!health || health.key !== keyOf(settings)) return true;
  if (health.ok) return true;
  if (Date.now() - health.checkedAt < RECHECK_AFTER_MS) return false;
  checking ??= checkOllama(settings).finally(() => (checking = null));
  return true;
}

// Why the last health check failed ("unavailable" | "model_missing"), or null
export const ollamaProblem = (settings) => (health && health.key === keyOf(settings) && !health.ok ? health.reason : null);

// Forgets the last health check (for tests)
export function resetOllamaHealth() {
  health = null;
  checking = null;
}

// Zod schema -> the JSON schema Ollama's "format" takes
const jsonSchemaOf = (schema) => {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema);
  return rest;
};

// A rough token count (about 3 characters a token, on the safe side)
const estimateTokens = (text) => Math.ceil(text.length / 3);

// POSTs JSON with node:http, not fetch: with stream: false Ollama sends nothing (not even the
// headers) until the whole answer is written, which on a CPU takes minutes, and fetch (undici)
// gives up after 300 s without headers whatever the timeout. Here the only limit is ours.
// Resolves { status, text }; rejects with { timedOut: true } at the deadline, { cancelled: true }
// when `signal` aborts (the request is dropped, so Ollama stops working on it), or a socket error.
function postJSON(url, body, timeoutMs, signal, headers = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(Object.assign(new Error("cancelled"), { cancelled: true }));
    const target = new URL(url);
    const payload = JSON.stringify(body);
    const request = (target.protocol === "https:" ? https : http).request(
      target,
      { method: "POST", headers: { ...headers, "content-type": "application/json", "content-length": Buffer.byteLength(payload) } },
      (response) => {
        let text = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => resolve({ status: response.statusCode, text }));
        response.on("error", reject);
      }
    );
    const timer = setTimeout(() => request.destroy(Object.assign(new Error("timed out"), { timedOut: true })), timeoutMs);
    const cancel = () => request.destroy(Object.assign(new Error("cancelled"), { cancelled: true }));
    signal?.addEventListener("abort", cancel, { once: true });
    request.on("error", reject);
    request.on("close", () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    });
    request.end(payload);
  });
}

// One /api/chat request. Returns the response body, or throws an AIProviderError.
async function chat(settings, body, deadline, signal) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw timeoutError(settings);
  const name = nameOf(settings);
  let response;
  try {
    response = await postJSON(`${settings.url}/api/chat`, body, remaining, signal, authHeaders(settings));
  } catch (error) {
    if (error.timedOut) throw timeoutError(settings);
    // Cancelled by the app (e.g. "Use quick import instead"): Ollama itself is fine
    if (error.cancelled) throw new AIProviderError("cancelled", "the request was cancelled");
    remember(settings, { ok: false, reason: "unavailable", message: `not reachable at ${settings.url}` });
    throw new AIProviderError("unavailable", `${name} isn't reachable at ${settings.url} (${error.code ?? error.message})`);
  }
  // A wrong key, a usage limit or a server error: said plainly, whatever the body (it may not
  // be JSON, e.g. a proxy's HTML error page), and Ollama is skipped for a minute
  const reason = reasonForStatus(response.status);
  if (reason) {
    remember(settings, { ok: false, reason, message: `HTTP ${response.status}` });
    throw new AIProviderError(reason, `${name} ${STATUS_TEXT[reason](settings)} (HTTP ${response.status})`);
  }
  let data;
  try {
    data = JSON.parse(response.text);
  } catch {
    throw new AIProviderError("error", `${name} answered HTTP ${response.status} without JSON`);
  }
  if (response.status < 200 || response.status >= 300) {
    const message = String(data?.error ?? `HTTP ${response.status}`).slice(0, 200);
    if (response.status === 404 && /not found/i.test(message)) {
      remember(settings, { ok: false, reason: "model_missing", message: `model ${settings.model} isn't available` });
      throw new AIProviderError(
        "model_missing",
        settings.cloud ? `${name} has no model ${settings.model} (see https://ollama.com/search?c=cloud)` : `Ollama has no model ${settings.model} (run: ollama pull ${settings.model})`
      );
    }
    throw new AIProviderError("error", `${name} error ${response.status}: ${message}`);
  }
  return data;
}

const nameOf = (settings) => (settings.cloud ? "Ollama Cloud" : "Ollama");
const timeoutError = (settings) => new AIProviderError("timeout", `${nameOf(settings)} (${settings.model}) didn't finish within ${settings.timeoutMs} ms`);

// Ollama Cloud: the instructions for answering in JSON, added to the system prompt
const jsonInstructions = (schema) =>
  [
    "Reply with JSON only: a single JSON object that matches the JSON schema below.",
    "No text before or after it, no Markdown and no code fence. Use exactly the property names in the schema.",
    "<json_schema>",
    JSON.stringify(jsonSchemaOf(schema)),
    "</json_schema>",
  ].join("\n");

// The JSON value in a model's reply: the whole reply, or the part inside a ```json fence, or
// from the first "{" to the last "}" (a model without structured outputs may add a sentence
// around it). Throws if there's none.
export function extractJSON(content) {
  const text = content.trim();
  const candidates = [text];
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  if (fenced) candidates.push(fenced[1].trim());
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(text.slice(start, end + 1));
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // Try the next way of reading it
    }
  }
  throw new SyntaxError("no JSON in the reply");
}

// settings: ollamaSettings(), with timeoutMs the limit for this request (retries included)
// { system, user, schema (zod, or null for text), maxTokens, temperature, signal (to cancel) }
// Returns { output, usage: { inputTokens, outputTokens }, model, attempts }
export async function ollamaGenerate(settings, { system, user, schema, maxTokens, temperature, signal }) {
  // Ollama silently cuts the start of a prompt that doesn't fit its context window (the system
  // prompt first), so a request that wouldn't fit is refused here instead
  // Ollama Cloud: no "format", so the schema and "Reply with JSON only" go in the system prompt
  const promptJSON = Boolean(schema) && settings.cloud;
  const systemPrompt = promptJSON ? `${system}\n\n${jsonInstructions(schema)}` : system;
  const inputTokens = estimateTokens(systemPrompt) + estimateTokens(user);
  const room = settings.numCtx - inputTokens;
  if (room < MIN_ANSWER_TOKENS) {
    throw new AIProviderError("too_long", `the request (about ${inputTokens} tokens) doesn't fit Ollama's context window of ${settings.numCtx} tokens (OLLAMA_NUM_CTX)`);
  }
  const body = {
    model: settings.model,
    stream: false,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: user },
    ],
    options: { temperature, num_ctx: settings.numCtx, num_predict: Math.min(maxTokens, room) },
    ...(schema && !promptJSON && { format: jsonSchemaOf(schema) }),
  };

  const deadline = Date.now() + settings.timeoutMs;
  const usage = { inputTokens: 0, outputTokens: 0 };
  const attempts = schema ? 2 : 1; // JSON: one retry when the reply isn't valid
  let problem = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const data = await chat(settings, body, deadline, signal);
    usage.inputTokens += data.prompt_eval_count ?? 0;
    usage.outputTokens += data.eval_count ?? 0;
    // Cut off at num_predict: the answer is incomplete, never use part of it
    if (data.done_reason === "length") throw new AIProviderError("too_long", `${nameOf(settings)}'s answer was cut off at ${body.options.num_predict} tokens`);
    // Only the answer: a thinking model's reasoning is in message.thinking, never used
    const content = data.message?.content ?? "";
    if (!schema) {
      if (!content.trim()) throw new AIProviderError("invalid_output", `${nameOf(settings)} returned an empty answer`);
      return { output: content, usage, model: data.model ?? settings.model, attempts: attempt };
    }
    let json;
    try {
      json = promptJSON ? extractJSON(content) : JSON.parse(content);
    } catch {
      problem = "not valid JSON"; // Not the parser's message: it quotes the output
      continue;
    }
    const parsed = schema.safeParse(json);
    if (parsed.success) return { output: parsed.data, usage, model: data.model ?? settings.model, attempts: attempt };
    const issue = parsed.error.issues[0];
    problem = `didn't match the schema (${issue?.path.join(".") || "root"}: ${issue?.code ?? "invalid"})`;
  }
  const error = new AIProviderError("invalid_output", `${nameOf(settings)}'s answer was ${problem}, ${attempts} times`);
  error.usage = usage;
  throw error;
}
