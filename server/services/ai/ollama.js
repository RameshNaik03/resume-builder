import { z } from "zod";
import { AIProviderError } from "./errors.js";

// Ollama, a model running on this computer (https://ollama.com). One request per call to
// /api/chat with stream: false. For JSON, the schema goes in "format" (Ollama then constrains the
// output to it); the reply is still parsed and validated, retried once if it isn't valid, and
// otherwise reported as invalid_output so the layer moves on to the next provider.

const HEALTH_TIMEOUT_MS = 3000;
const RECHECK_AFTER_MS = 60_000; // A failed health check is tried again after a minute
const MIN_ANSWER_TOKENS = 512;

// The last health check, per URL and model: { key, ok, reason, message, checkedAt }
let health = null;
let checking = null;

const keyOf = ({ url, model }) => `${url}|${model}`;
// "qwen2.5" is the same model as "qwen2.5:latest"
const withTag = (name) => (name.includes(":") ? name : `${name}:latest`);

// Asks /api/tags whether Ollama answers and has the model.
// Returns { ok, reason?, message, models }; reason: "unavailable" | "model_missing"
export async function checkOllama(settings) {
  let models;
  try {
    const response = await fetch(`${settings.url}/api/tags`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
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
  const result = pulled
    ? { ok: true, message: `reachable at ${settings.url}, model ${settings.model} is pulled`, models }
    : { ok: false, reason: "model_missing", message: `model ${settings.model} isn't pulled (run: ollama pull ${settings.model})`, models };
  remember(settings, result);
  return result;
}

function remember(settings, result) {
  health = { key: keyOf(settings), ok: result.ok, reason: result.reason, message: result.message, checkedAt: Date.now() };
}

// Whether Ollama may be used now, without waiting: true when it's healthy or not checked yet.
// After a failed check it's false, and a new check starts in the background once a minute (so
// starting Ollama, or pulling the model, works without restarting the server).
export function ollamaUsable(settings) {
  if (!health || health.key !== keyOf(settings)) return true;
  if (health.ok) return true;
  if (Date.now() - health.checkedAt > RECHECK_AFTER_MS && !checking) {
    checking = checkOllama(settings).finally(() => (checking = null));
  }
  return false;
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

// One /api/chat request. Returns the response body, or throws an AIProviderError.
async function chat(settings, body, deadline) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw timeoutError(settings);
  let response;
  try {
    response = await fetch(`${settings.url}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(remaining),
    });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") throw timeoutError(settings);
    remember(settings, { ok: false, reason: "unavailable", message: `not reachable at ${settings.url}` });
    throw new AIProviderError("unavailable", `Ollama isn't reachable at ${settings.url} (${error.cause?.code ?? error.message})`);
  }
  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") throw timeoutError(settings);
    throw new AIProviderError("error", `Ollama answered HTTP ${response.status} without JSON`);
  }
  if (!response.ok) {
    const message = String(data?.error ?? `HTTP ${response.status}`).slice(0, 200);
    if (response.status === 404 && /not found/i.test(message)) {
      remember(settings, { ok: false, reason: "model_missing", message: `model ${settings.model} isn't pulled` });
      throw new AIProviderError("model_missing", `Ollama has no model ${settings.model} (run: ollama pull ${settings.model})`);
    }
    throw new AIProviderError("error", `Ollama error ${response.status}: ${message}`);
  }
  return data;
}

const timeoutError = (settings) => new AIProviderError("timeout", `Ollama (${settings.model}) didn't finish within ${settings.timeoutMs} ms (OLLAMA_TIMEOUT_MS)`);

// { system, user, schema (zod, or null for text), maxTokens, temperature }
// Returns { output, usage: { inputTokens, outputTokens }, model, attempts }
export async function ollamaGenerate(settings, { system, user, schema, maxTokens, temperature }) {
  // Ollama silently cuts the start of a prompt that doesn't fit its context window (the system
  // prompt first), so a request that wouldn't fit is refused here instead
  const inputTokens = estimateTokens(system) + estimateTokens(user);
  const room = settings.numCtx - inputTokens;
  if (room < MIN_ANSWER_TOKENS) {
    throw new AIProviderError("too_long", `the request (about ${inputTokens} tokens) doesn't fit Ollama's context window of ${settings.numCtx} tokens (OLLAMA_NUM_CTX)`);
  }
  const body = {
    model: settings.model,
    stream: false,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    options: { temperature, num_ctx: settings.numCtx, num_predict: Math.min(maxTokens, room) },
    ...(schema && { format: jsonSchemaOf(schema) }),
  };

  const deadline = Date.now() + settings.timeoutMs;
  const usage = { inputTokens: 0, outputTokens: 0 };
  const attempts = schema ? 2 : 1; // JSON: one retry when the reply isn't valid
  let problem = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    const data = await chat(settings, body, deadline);
    usage.inputTokens += data.prompt_eval_count ?? 0;
    usage.outputTokens += data.eval_count ?? 0;
    // Cut off at num_predict: the answer is incomplete, never use part of it
    if (data.done_reason === "length") throw new AIProviderError("too_long", `Ollama's answer was cut off at ${body.options.num_predict} tokens`);
    const content = data.message?.content ?? "";
    if (!schema) {
      if (!content.trim()) throw new AIProviderError("invalid_output", "Ollama returned an empty answer");
      return { output: content, usage, model: data.model ?? settings.model, attempts: attempt };
    }
    let json;
    try {
      json = JSON.parse(content);
    } catch {
      problem = "not valid JSON"; // Not the parser's message: it quotes the output
      continue;
    }
    const parsed = schema.safeParse(json);
    if (parsed.success) return { output: parsed.data, usage, model: data.model ?? settings.model, attempts: attempt };
    const issue = parsed.error.issues[0];
    problem = `didn't match the schema (${issue?.path.join(".") || "root"}: ${issue?.code ?? "invalid"})`;
  }
  const error = new AIProviderError("invalid_output", `Ollama's answer was ${problem}, ${attempts} times`);
  error.usage = usage;
  throw error;
}
