import { startFakeClaude } from "./fakeClaude.js";
import { startFakeOllama } from "./fakeOllama.js";

// A stand-in AI provider for the AI tests: the Claude API by default, or Ollama when
// AI_TEST_PROVIDER=ollama (npm run test:ollama). The same tests, and the same safety checks,
// then run against both providers.
//   respond(request) - returns the JSON the model should "write", or { status, error } for an
//                      error. request is the same shape for both providers:
//                      { system, messages: [{ role: "user", content }] }
// Returns { provider, requests (in that shape), close }
export const TEST_PROVIDER = process.env.AI_TEST_PROVIDER === "ollama" ? "ollama" : "anthropic";

export async function startFakeAI(respond) {
  if (TEST_PROVIDER === "anthropic") {
    const fake = await startFakeClaude(respond);
    return { provider: "anthropic", ...fake };
  }
  const requests = [];
  const asClaude = (request) => ({
    system: request.messages.find((message) => message.role === "system")?.content ?? "",
    messages: request.messages.filter((message) => message.role === "user").map(({ role, content }) => ({ role, content })),
  });
  const fake = await startFakeOllama((request) => {
    const normalized = asClaude(request);
    requests.push(normalized);
    return respond(normalized);
  });
  return { provider: "ollama", requests, close: fake.close };
}
