// Importing a resume, with progress: the server streams one JSON object a line
// (Accept: application/x-ndjson):
//   { type: "step", step: "extracting" | "ai" | "rules" | "saving", importId? }
//   then { type: "done", status: 201, body } or { type: "error", status, message }

export const IMPORT_STREAM = "application/x-ndjson";

// The complete lines received so far, as objects (a line still arriving is left out)
export function parseImportStream(text) {
  const lines = (text ?? "").split("\n");
  lines.pop(); // Empty if the text ends with a newline, otherwise a line still arriving
  return lines.filter((line) => line.trim()).map((line) => JSON.parse(line));
}

// The response body once the stream has ended, or throws an Error with the server's message
// (and status), like a failed request
export function importResult(text) {
  const last = parseImportStream(`${text ?? ""}\n`).at(-1);
  if (last?.type === "done") return last.body;
  const error = new Error(last?.type === "error" ? last.message : "The import stopped before it finished. Please try again.");
  error.status = last?.status;
  throw error;
}

// The message for a failed import: from the stream, or from a plain JSON error answered before the
// stream began (rate limit, file too large...), which arrives as text
export function importErrorMessage(error, fallback) {
  if (!error.response && error.message && error.status !== undefined) return error.message;
  const data = error.response?.data;
  if (typeof data === "string") {
    try {
      const message = JSON.parse(data).message;
      if (message) return message;
    } catch {
      // Not JSON
    }
  }
  return fallback(error);
}

// The steps the dialog lists: each { id, label, state: "done" | "active" | "todo" }.
//   uploading - the file is still being sent
//   step      - the server's current step (null until the first one arrives)
//   usesAI    - whether an AI reads the sections (null until the server says)
//   quick     - "Use quick import instead" was clicked
const STEP_INDEX = { extracting: 1, ai: 2, rules: 2, saving: 3 };
export function importSteps({ uploading, step = null, usesAI = null, quick = false }) {
  const sections = quick ? "Quick import: finding sections" : usesAI === true ? "Understanding sections with AI" : usesAI === false ? "Finding sections" : "Understanding sections";
  const labels = ["Reading file", "Extracting text", sections, "Saving"];
  const ids = ["upload", "extracting", "sections", "saving"];
  const current = uploading ? 0 : (STEP_INDEX[step] ?? 1);
  return ids.map((id, i) => ({ id, label: labels[i], state: i < current ? "done" : i === current ? "active" : "todo" }));
}

// "0:07", "1:42"
export const formatElapsed = (ms) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

// What the editor's import banner adds about the AI step, or null when there's nothing to add
//   aiStatus - "used" | "failed" | "skipped" | "off" (from the import)
//   aiNotice - the server's notice (why AI wasn't used)
export function importAiNote(aiStatus, aiNotice) {
  if (aiStatus === "skipped") return "You chose quick import, so AI was skipped and the sections were found by the rule-based parser. Please review each section carefully.";
  if (aiStatus === "failed") {
    const why = aiNotice ? `${aiNotice.replace(/\.$/, "")}. ` : "AI couldn't read this resume, so the sections were found by the rule-based parser. ";
    return `${why}Please review each section carefully.`;
  }
  return null;
}
