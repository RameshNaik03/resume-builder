import { test } from "node:test";
import assert from "node:assert/strict";
import { tailoringAiStatus } from "./aiStatus.js";

// The bug: Ollama took longer than the timeout, the rules tailored the copy, and the page said
// "AI is off" although AI was on. A failed AI run must not be reported as AI being off.
test("tailoring AI status: a failed AI run is not 'AI is off'", () => {
  const timedOut = { tailoredWith: "rules", aiStatus: "failed", aiNotice: "Ollama (qwen2.5:7b) took longer than 600 seconds (the local model may be too slow on this computer), so this was tailored with rules only." };
  assert.equal(tailoringAiStatus(timedOut, true), "failed");
  assert.equal(tailoringAiStatus({ ...timedOut, aiStatus: undefined }, true), "failed", "saved before aiStatus existed: the notice tells");

  assert.equal(tailoringAiStatus({ tailoredWith: "rules+ai", aiStatus: "used", aiNotice: "Tailored with Ollama (qwen2.5:7b)." }, true), "used");
  assert.equal(tailoringAiStatus({ tailoredWith: "rules", aiStatus: "off", aiNotice: null }, false), "off", "AI_PROVIDERS off");
  assert.equal(tailoringAiStatus({ tailoredWith: "rules" }, false), "off", "an old job without notices");
  assert.equal(tailoringAiStatus(null, false), "off");
  assert.equal(tailoringAiStatus(null, true), null);
});
