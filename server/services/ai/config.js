// The AI settings, read from the environment on every call (the tests change them at run time).
//   AI_PROVIDERS      - the providers to try, in order: "ollama", "anthropic", "ollama,anthropic".
//                       Empty or "off": rules only. Not set at all: Claude when ANTHROPIC_API_KEY
//                       is set (the behaviour before providers existed), else rules only.
//   OLLAMA_URL        - where Ollama listens (default http://localhost:11434), or
//                       https://ollama.com for Ollama Cloud
//   OLLAMA_API_KEY    - sent as "Authorization: Bearer <key>" on every Ollama request when set.
//                       Required for Ollama Cloud (https://ollama.com/settings/keys); local
//                       Ollama needs none. Never logged.
//   OLLAMA_CLOUD      - "true" / "false" to say whether OLLAMA_URL is Ollama Cloud. Not needed:
//                       it's worked out from the URL (ollama.com). For a proxy in front of it.
//   OLLAMA_MODEL      - the model (default qwen2.5:7b; on Ollama Cloud e.g. gpt-oss:120b)
//   OLLAMA_TIMEOUT_MS - how long one request may take, retries included (default 600000: a 7B
//                       model on a laptop CPU writes about 5 tokens a second, so tailoring a
//                       real resume takes minutes)
//   OLLAMA_NUM_CTX    - the context window Ollama is asked for, in tokens (default 16384)
//   AI_IMPORT_TIMEOUT_MS - the most a resume import waits for one AI provider (default 60000):
//                       the person is watching the upload, so after that the rule-based parser
//                       reads it. Tailoring and cover letters keep the provider's longer timeout.
//   AI_DAILY_LIMIT_PER_USER - the most AI requests one user (or one visitor, if logged out) may
//                       make per day (UTC). After that their features use the rules until
//                       tomorrow. Empty or 0: no limit. With Ollama Cloud, set it (e.g. 10) so
//                       one visitor can't use up the account's shared limit.

export const KNOWN_PROVIDERS = ["ollama", "anthropic"];
export const DEFAULT_OLLAMA_URL = "http://localhost:11434";
export const DEFAULT_OLLAMA_MODEL = "qwen2.5:7b";
export const DEFAULT_OLLAMA_TIMEOUT_MS = 600_000;
export const DEFAULT_OLLAMA_NUM_CTX = 16_384;
export const DEFAULT_AI_IMPORT_TIMEOUT_MS = 60_000;

// Features with their own, shorter time limit: the setting and its default
const FEATURE_TIMEOUTS = { import: ["AI_IMPORT_TIMEOUT_MS", DEFAULT_AI_IMPORT_TIMEOUT_MS] };

const positiveInt = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : fallback;
};

// The providers listed in AI_PROVIDERS, in order (unknown names are left out; checkEnv warns)
export function configuredProviders(env = process.env) {
  const raw = env.AI_PROVIDERS;
  if (raw === undefined) return env.ANTHROPIC_API_KEY ? ["anthropic"] : [];
  const names = raw
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  if (names.includes("off")) return [];
  return [...new Set(names.filter((name) => KNOWN_PROVIDERS.includes(name)))];
}

// Names in AI_PROVIDERS that aren't providers (for checkEnv's warning)
export const unknownProviders = (env = process.env) =>
  (env.AI_PROVIDERS ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter((name) => name && name !== "off" && !KNOWN_PROVIDERS.includes(name));

// A feature's own time limit per provider in ms, or null when it uses the provider's timeout
export function featureTimeoutMs(feature, env = process.env) {
  const own = FEATURE_TIMEOUTS[feature];
  return own ? positiveInt(env[own[0]], own[1]) : null;
}

// Whether a URL is Ollama Cloud (ollama.com or one of its subdomains)
export function isOllamaCloudUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "ollama.com" || host.endsWith(".ollama.com");
  } catch {
    return false;
  }
}

export function ollamaSettings(env = process.env) {
  const url = (env.OLLAMA_URL?.trim() || DEFAULT_OLLAMA_URL).replace(/\/+$/, "");
  const override = env.OLLAMA_CLOUD?.trim().toLowerCase();
  return {
    url,
    model: env.OLLAMA_MODEL?.trim() || DEFAULT_OLLAMA_MODEL,
    timeoutMs: positiveInt(env.OLLAMA_TIMEOUT_MS, DEFAULT_OLLAMA_TIMEOUT_MS),
    numCtx: positiveInt(env.OLLAMA_NUM_CTX, DEFAULT_OLLAMA_NUM_CTX),
    apiKey: env.OLLAMA_API_KEY?.trim() || null,
    cloud: override === "true" ? true : override === "false" ? false : isOllamaCloudUrl(url),
  };
}

// AI_DAILY_LIMIT_PER_USER as a number, or 0 for no limit
export const dailyAILimit = (env = process.env) => positiveInt(env.AI_DAILY_LIMIT_PER_USER, 0);
