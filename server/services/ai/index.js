import { configuredProviders, dailyAILimit, featureTimeoutMs, ollamaSettings } from "./config.js";
import { featureOf } from "./features.js";
import { checkOllama, ollamaGenerate, ollamaProblem, ollamaUsable } from "./ollama.js";
import { anthropicGenerate, CLAUDE_TIMEOUT_MS } from "./anthropic.js";
import { takeAIRequest } from "./usage.js";

// The one way features talk to an AI model. Every feature (import parsing, ATS feedback, the
// optimizer, job analysis, tailoring, cover letters) calls generateJSON or generateText; none
// calls a provider directly.
//
// The providers in AI_PROVIDERS are tried in order. When one fails (an error, a timeout, output
// that isn't valid), the next is tried; when all fail the result has output: null and the feature
// uses its rules. A result is always whole: a cut-off or invalid answer is never returned.
// Every result carries a notice for the user naming the provider and model, e.g.
// "Tailored with Ollama (qwen2.5:7b)." Logs give the feature, provider, model, token counts and
// time, never the prompt or the output (they contain the resume).

export { TEMPERATURE } from "./features.js";

const NAMES = { ollama: "Ollama", anthropic: "Claude" };

// "Ollama Cloud" when OLLAMA_URL is ollama.com
const nameOf = (provider) => (provider === "ollama" && ollamaSettings().cloud ? "Ollama Cloud" : (NAMES[provider] ?? provider));
const modelOf = (provider, feature) => (provider === "ollama" ? ollamaSettings().model : featureOf(feature).claude.model);
const labelOf = (provider, model) => `${nameOf(provider)} (${model})`;

// The configured providers that can be used right now: Claude with a key, Ollama unless its last
// health check failed (it's checked again in the background once a minute)
export function availableProviders() {
  return configuredProviders().filter((provider) => (provider === "anthropic" ? Boolean(process.env.ANTHROPIC_API_KEY) : ollamaUsable(ollamaSettings())));
}

export const isAIEnabled = () => availableProviders().length > 0;

const seconds = (ms) => {
  const value = Math.max(1, Math.round(ms / 1000));
  return `${value} second${value === 1 ? "" : "s"}`;
};

// How long one provider may take for this feature: the provider's own timeout (OLLAMA_TIMEOUT_MS,
// or Claude's), or the feature's shorter limit (an import: AI_IMPORT_TIMEOUT_MS)
export function timeLimitMs(feature, provider) {
  const providerMs = provider === "ollama" ? ollamaSettings().timeoutMs : (featureOf(feature).claude.timeoutMs ?? CLAUDE_TIMEOUT_MS);
  const own = featureTimeoutMs(feature);
  return own ? Math.min(own, providerMs) : providerMs;
}

// Why a provider failed, for the user ("Ollama (qwen2.5:7b) took longer than 120 seconds")
function failureText({ provider, model, reason, timeoutMs }) {
  const name = labelOf(provider, model);
  const cloud = provider === "ollama" && ollamaSettings().cloud;
  const local = provider === "ollama" && !cloud;
  switch (reason) {
    case "timeout":
      return local
        ? `${name} took longer than ${seconds(timeoutMs ?? ollamaSettings().timeoutMs)} (the local model may be too slow on this computer)`
        : `${name} took too long to answer`;
    case "cancelled":
      return `${name} was skipped at your request`;
    case "unavailable":
      return local ? `${name} isn't running` : `${name} couldn't be reached`;
    case "model_missing":
      return cloud ? `${name} isn't offered by Ollama Cloud` : `${name} isn't installed (run: ollama pull ${model})`;
    case "invalid_output":
      return `${name} gave an answer that couldn't be used`;
    case "too_long":
      return `${name} couldn't fit the whole answer`;
    case "refusal":
      return `${name} declined this request`;
    case "auth":
      return `${name} rejected the API key`;
    case "no_key":
      return `${name} isn't set up (ANTHROPIC_API_KEY is empty)`;
    case "rate_limit":
      return cloud ? "Ollama Cloud's free limit is reached" : `${name} is busy right now`;
    case "server_error":
      return `${name} had a problem on its side`;
    default:
      return `${name} returned an error`;
  }
}
const upperFirst = (text) => text[0].toUpperCase() + text.slice(1);
const joinFailures = (failures) => failures.map(failureText).join("; ");
// A limit or an outage passes: say so
const tryLater = (failures) => (failures.some(({ reason }) => ["rate_limit", "server_error"].includes(reason)) ? " Try again later." : "");

// The notice when the rules did the work although AI is configured:
//   failures - what went wrong with each provider tried (none: no provider was usable)
// null when AI is switched off (AI_PROVIDERS empty, or no key): the pages say so already.
export function rulesNotice(feature, failures = []) {
  const { rules } = featureOf(feature);
  if (failures.length) return `${upperFirst(joinFailures(failures))}, so this was ${rules}.${tryLater(failures)}`;
  // Configured but not usable right now: say why
  const usable = availableProviders();
  const unusable = configuredProviders()
    .filter((provider) => !usable.includes(provider))
    .map((provider) => ({
      provider,
      model: modelOf(provider, feature),
      reason: provider === "anthropic" ? "no_key" : (ollamaProblem(ollamaSettings()) ?? "unavailable"),
    }));
  if (!unusable.length || usable.length) return null;
  return `${upperFirst(joinFailures(unusable))}, so this was ${rules}.${tryLater(unusable)}`;
}

// The notice when the user has used today's AI requests (AI_DAILY_LIMIT_PER_USER)
const dailyLimitNotice = (feature, limit) =>
  `You've used today's ${limit} AI request${limit === 1 ? "" : "s"}, so this was ${featureOf(feature).rules}. AI is available again tomorrow.`;

function successNotice(feature, provider, model, failures) {
  const { done } = featureOf(feature);
  return failures.length ? `${done} ${labelOf(provider, model)} instead: ${joinFailures(failures)}.` : `${done} ${labelOf(provider, model)}.`;
}

function logUsage(feature, provider, model, usage, started, extra = "") {
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`[ai] ${feature}: ${provider} ${model}, ${usage.inputTokens} input + ${usage.outputTokens} output tokens, ${elapsed} s${extra}`);
}

async function generate(feature, { system, user, schema = null, maxTokens = 4000, temperature = 0.2, signal }) {
  const { log, claude } = featureOf(feature);
  const failures = [];
  const providers = availableProviders();
  // One AI request against today's limit, counted once (retries and fallbacks included)
  if (providers.length) {
    const { allowed, limit } = await takeAIRequest();
    if (!allowed) {
      console.info(`${log}: today's AI limit (${limit}) is reached for this user, so the rules are used`);
      const failure = { provider: providers[0], model: modelOf(providers[0], feature), reason: "daily_limit" };
      return { output: null, usage: null, provider: null, model: null, failures: [failure], notice: dailyLimitNotice(feature, limit) };
    }
  }
  for (const provider of providers) {
    const started = Date.now();
    const timeoutMs = timeLimitMs(feature, provider);
    // Cancelled (e.g. "Use quick import instead"): no provider is tried after that
    if (signal?.aborted) {
      failures.push({ provider, model: modelOf(provider, feature), reason: "cancelled" });
      break;
    }
    try {
      const result =
        provider === "ollama"
          ? await ollamaGenerate({ ...ollamaSettings(), timeoutMs }, { system, user, schema, maxTokens, temperature, signal })
          : await anthropicGenerate({ system, user, schema, maxTokens, claude, timeoutMs, signal });
      logUsage(feature, provider, result.model, result.usage, started, result.attempts > 1 ? ` (${result.attempts} attempts)` : "");
      return { output: result.output, usage: result.usage, provider, model: result.model, failures, notice: successNotice(feature, provider, result.model, failures) };
    } catch (error) {
      const failure = { provider, model: modelOf(provider, feature), reason: error.reason ?? "error", timeoutMs };
      failures.push(failure);
      if (failure.reason === "cancelled") {
        console.info(`${log}: ${labelOf(provider, failure.model)} cancelled after ${((Date.now() - started) / 1000).toFixed(1)} s`);
        break;
      }
      console.error(`${log}: ${labelOf(provider, failure.model)} failed (${failure.reason}): ${error.message}`);
      if (error.usage) logUsage(feature, provider, failure.model, error.usage, started, " (not used)");
    }
  }
  return { output: null, usage: null, provider: null, model: null, failures, notice: rulesNotice(feature, failures) };
}

// The output as an object matching `schema` (a zod schema), or output: null when no provider
// could produce one (the feature then uses its rules).
//   feature     - a key of FEATURES (features.js): names it in logs and notices, picks Claude's model
//   system/user - the prompts
//   maxTokens   - the longest answer allowed
//   temperature - Ollama's sampling temperature (see TEMPERATURE)
//   signal      - optional AbortSignal: aborting it cancels the request in progress, and no other
//                 provider is tried (failures then end with reason "cancelled")
// Each provider gets timeLimitMs(feature, provider).
// Returns { output, usage: { inputTokens, outputTokens }, provider, model, failures, notice }
export const generateJSON = ({ feature, schema, ...request }) => generate(feature, { ...request, schema });

// The same for plain text: output is a string (or null)
export const generateText = ({ feature, ...request }) => generate(feature, { ...request, schema: null });

// At startup: logs which providers will be used, and whether Ollama answers and has the model
export async function checkAIProviders() {
  const providers = configuredProviders();
  if (!providers.length) {
    console.log("AI: off (AI_PROVIDERS is empty or \"off\", or no provider is configured): every feature uses its rules");
    return { providers, ollama: null };
  }
  console.log(`AI providers, in order: ${providers.join(" -> ")} -> rules`);
  const limit = dailyAILimit();
  console.log(limit ? `AI: at most ${limit} AI requests per user per day (AI_DAILY_LIMIT_PER_USER)` : "AI: no daily limit per user (AI_DAILY_LIMIT_PER_USER is empty)");
  let ollama = null;
  for (const provider of providers) {
    if (provider === "anthropic") {
      if (process.env.ANTHROPIC_API_KEY) console.log("Claude: ANTHROPIC_API_KEY is set");
      else console.warn("Claude: listed in AI_PROVIDERS but ANTHROPIC_API_KEY is empty, so it's skipped");
      continue;
    }
    const settings = ollamaSettings();
    const name = nameOf("ollama");
    // Whether a key is set, never the key
    const key = settings.apiKey ? ", API key set" : "";
    ollama = await checkOllama(settings);
    if (ollama.ok) {
      console.log(`${name}: ${ollama.message}${key} (timeout ${seconds(settings.timeoutMs)}, imports ${seconds(timeLimitMs("import", "ollama"))})`);
    } else {
      const next = providers.slice(providers.indexOf("ollama") + 1).find((provider) => provider !== "anthropic" || process.env.ANTHROPIC_API_KEY);
      console.warn(`${name}: ${ollama.message}${key}. Using ${next ? NAMES[next] : "rules only"} until it's ready.`);
      if (settings.cloud) {
        if (ollama.reason === "model_missing") console.warn("  Pick a model from https://ollama.com/search?c=cloud for OLLAMA_MODEL, e.g. gpt-oss:120b");
        else if (ollama.reason === "auth") console.warn("  Create a key at https://ollama.com/settings/keys and set OLLAMA_API_KEY");
      } else if (ollama.reason === "model_missing") console.warn(`  run: ollama pull ${settings.model}`);
      else if (ollama.reason === "unavailable") console.warn(`  Start Ollama (the app, or: ollama serve), then run: ollama pull ${settings.model}`);
    }
  }
  return { providers, ollama };
}
