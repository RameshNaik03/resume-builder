import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AIProviderError } from "./errors.js";

// Claude, through the Anthropic SDK (only when ANTHROPIC_API_KEY is set). The model and effort
// come from the feature (features.js). Structured outputs make Claude's reply follow the schema,
// and messages.parse() validates it. Temperature isn't sent: these models choose their own.

export const CLAUDE_TIMEOUT_MS = 90 * 1000; // Unless the feature sets its own (features.js)

// One client per key and base URL (the tests point it at a local stand-in)
let client = null;
let clientKey = null;
const getClient = () => {
  const key = `${process.env.ANTHROPIC_API_KEY}|${process.env.ANTHROPIC_BASE_URL ?? ""}`;
  if (!client || clientKey !== key) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: CLAUDE_TIMEOUT_MS, maxRetries: 1 });
    clientKey = key;
  }
  return client;
};

const toProviderError = (error) => {
  if (error instanceof Anthropic.APIUserAbortError) return new AIProviderError("cancelled", "the request was cancelled");
  if (error instanceof Anthropic.AuthenticationError) return new AIProviderError("auth", "invalid ANTHROPIC_API_KEY");
  if (error instanceof Anthropic.RateLimitError) return new AIProviderError("rate_limit", "rate limited by the Claude API");
  if (error instanceof Anthropic.APIConnectionTimeoutError) return new AIProviderError("timeout", "request timed out");
  if (error instanceof Anthropic.APIConnectionError) return new AIProviderError("unavailable", "couldn't reach the Claude API");
  if (error instanceof Anthropic.APIError) return new AIProviderError("error", `API error ${error.status}: ${error.message}`);
  return new AIProviderError("invalid_output", error.message);
};

// { system, user, schema (zod, or null for text), maxTokens, claude: { model, effort, fallbacks },
//   timeoutMs (the limit for this request), signal (to cancel) }
// Returns { output, usage: { inputTokens, outputTokens }, model }
export async function anthropicGenerate({ system, user, schema, maxTokens, claude, timeoutMs, signal }) {
  const request = {
    model: claude.model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { effort: claude.effort, ...(schema && { format: (claude.fallbacks ? betaZodOutputFormat : zodOutputFormat)(schema) }) },
  };
  let response;
  try {
    const api = claude.fallbacks ? getClient().beta.messages : getClient().messages;
    const call = schema ? api.parse.bind(api) : api.create.bind(api);
    response = await call(
      claude.fallbacks ? { ...request, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } : request,
      { timeout: timeoutMs ?? claude.timeoutMs ?? CLAUDE_TIMEOUT_MS, ...(signal && { signal }) }
    );
  } catch (error) {
    throw toProviderError(error);
  }

  const usage = { inputTokens: response.usage?.input_tokens ?? 0, outputTokens: response.usage?.output_tokens ?? 0 };
  // Cut off: the JSON is incomplete, so never use part of it
  if (response.stop_reason === "max_tokens") throw Object.assign(new AIProviderError("too_long", `the answer was cut off at ${maxTokens} tokens`), { usage });
  if (response.stop_reason === "refusal") throw Object.assign(new AIProviderError("refusal", "the model declined this request"), { usage });

  const output = schema
    ? response.parsed_output
    : response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("");
  if (output === null || output === undefined || output === "") throw Object.assign(new AIProviderError("invalid_output", "the reply didn't match the schema"), { usage });
  return { output, usage, model: response.model ?? claude.model };
}
