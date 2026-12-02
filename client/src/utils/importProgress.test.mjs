import { test } from "node:test";
import assert from "node:assert/strict";
import { formatElapsed, importAiNote, importErrorMessage, importResult, importSteps, parseImportStream } from "./importProgress.js";

const line = (object) => `${JSON.stringify(object)}\n`;

test("import stream: complete lines only, then the result or the server's error", () => {
  const partial = line({ type: "step", step: "extracting", ai: true }) + line({ type: "step", step: "ai", importId: "abc" }) + '{"type":"st';
  assert.deepEqual(
    parseImportStream(partial).map((event) => event.step),
    ["extracting", "ai"],
    "a line still arriving is left out"
  );
  assert.deepEqual(parseImportStream(""), []);
  assert.deepEqual(parseImportStream(undefined), []);

  const body = { resume: { _id: "r1" }, parsedWith: "rules", aiStatus: "skipped" };
  assert.deepEqual(importResult(partial.replace(/\{"type":"st$/, "") + line({ type: "done", status: 201, body })), body);
  assert.throws(() => importResult(line({ type: "step", step: "extracting" }) + line({ type: "error", status: 415, message: "This file isn't a valid PDF file." })), {
    message: "This file isn't a valid PDF file.",
  });
  assert.throws(() => importResult(line({ type: "step", step: "ai" })), /stopped before it finished/, "cut off: no half result");
});

test("import errors: from the stream, or a JSON error answered as text before it began", () => {
  const fallback = () => "fallback";
  let streamed;
  try {
    importResult(line({ type: "error", status: 422, message: "Scanned" }));
  } catch (error) {
    streamed = error;
  }
  assert.equal(importErrorMessage(streamed, fallback), "Scanned");
  assert.equal(importErrorMessage({ response: { status: 429, data: '{"message":"You\'ve reached the limit of 10 imports per hour."}' } }, fallback), "You've reached the limit of 10 imports per hour.");
  assert.equal(importErrorMessage({ response: { status: 502, data: "<html>Bad gateway</html>" } }, fallback), "fallback");
  assert.equal(importErrorMessage({ message: "Network Error" }, fallback), "fallback", "no response: the usual connection message");
});

test("import steps: reading file, extracting text, understanding sections (with AI or not), saving", () => {
  const view = (options) => importSteps(options).map((item) => `${item.label}:${item.state}`);
  assert.deepEqual(view({ uploading: true }), ["Reading file:active", "Extracting text:todo", "Understanding sections:todo", "Saving:todo"]);
  assert.deepEqual(view({ uploading: false, step: "extracting", usesAI: true }), ["Reading file:done", "Extracting text:active", "Understanding sections with AI:todo", "Saving:todo"]);
  assert.deepEqual(view({ uploading: false, step: "ai", usesAI: true }), ["Reading file:done", "Extracting text:done", "Understanding sections with AI:active", "Saving:todo"]);
  assert.deepEqual(view({ uploading: false, step: "ai", usesAI: true, quick: true })[2], "Quick import: finding sections:active", "after 'Use quick import instead'");
  assert.deepEqual(view({ uploading: false, step: "rules", usesAI: false })[2], "Finding sections:active", "AI off: no AI step");
  assert.deepEqual(view({ uploading: false, step: "saving", usesAI: true }).at(-1), "Saving:active");
  assert.deepEqual(view({ uploading: false, step: null })[1], "Extracting text:active", "uploaded, before the first step arrives");
});

test("elapsed time", () => {
  assert.equal(formatElapsed(0), "0:00");
  assert.equal(formatElapsed(7_900), "0:07");
  assert.equal(formatElapsed(102_000), "1:42");
  assert.equal(formatElapsed(-5), "0:00");
});

test("import banner: says when AI was skipped or timed out, so the sections get reviewed", () => {
  assert.match(importAiNote("skipped", "Ollama (qwen2.5:7b) was skipped at your request, so this was imported with the rule-based parser."), /quick import, so AI was skipped.*review each section/);
  const timedOut = "Ollama (qwen2.5:7b) took longer than 60 seconds (the local model may be too slow on this computer), so this was imported with the rule-based parser.";
  assert.equal(importAiNote("failed", timedOut), `${timedOut.slice(0, -1)}. Please review each section carefully.`);
  assert.match(importAiNote("failed", null), /AI couldn't read this resume.*review each section/);
  assert.equal(importAiNote("used", "Imported with Ollama (qwen2.5:7b)."), null);
  assert.equal(importAiNote("off", null), null, "AI off: the banner is as before");
  assert.equal(importAiNote(undefined, undefined), null, "an import from before aiStatus");
});
