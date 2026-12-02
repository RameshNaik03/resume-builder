import crypto from "node:crypto";
import Resume from "../models/Resume.js";
import extractText from "../services/import/extractText.js";
import parseWithAI from "../services/import/parseWithAI.js";
import { isAIEnabled, rulesNotice } from "../services/ai/index.js";
import parseWithRules from "../services/import/parseWithRules.js";
import sanitizeResume from "../services/import/sanitizeResume.js";
import detectDesign from "../services/import/detectDesign.js";
import { kindOf, saveOriginal } from "../services/import/originalFiles.js";

// "ramesh_naik-resume-2026.pdf" -> "ramesh naik resume 2026"
const titleFromFileName = (fileName) => {
  const title = fileName
    .replace(/\.[^.]+$/, "") // remove the extension
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  return title || "Imported Resume";
};

// Imports in progress whose AI step can be skipped: importId -> { userId, controller }.
// (In this server's memory: the app runs as one process.)
const running = new Map();

const NDJSON = "application/x-ndjson";

// POST /api/resumes/import (protected, multipart/form-data with a "file" field)
// Answers 201 { resume, parsedWith, aiNotice, aiStatus, warnings }:
//   aiStatus - "used" (an AI read it), "failed" (AI is on, but it timed out, errored or isn't
//              available, so the rule-based parser did), "skipped" ("Use quick import instead"),
//              or "off" (no AI configured)
// With "Accept: application/x-ndjson" the answer is streamed instead, one JSON object a line, so
// the page can show where the import is:
//   { type: "step", step: "extracting", ai }           - reading the text out of the file; ai: whether
//                                                        an AI will read the sections
//   { type: "step", step: "ai", importId }             - an AI is reading the sections; POST
//                                                        /resumes/import/:importId/quick skips it
//   { type: "step", step: "rules" }                    - the rule-based parser is reading them
//   { type: "step", step: "saving" }
//   { type: "done", status: 201, body: { ...as above } } or { type: "error", status, message }
// If the browser goes away before the end, the AI step is stopped and nothing is saved.
export const importResume = async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Please upload a PDF or DOCX file in a form field named "file"');
  }
  const streaming = (req.get("accept") ?? "").includes(NDJSON);
  const importId = crypto.randomUUID();
  const controller = new AbortController();
  running.set(importId, { userId: String(req.user._id), controller });

  let gone = false;
  res.on("close", () => {
    if (res.writableFinished) return;
    gone = true;
    controller.abort();
  });
  const send = (event) => !gone && res.write(`${JSON.stringify(event)}\n`);
  const step = (name, extra = {}) => streaming && send({ type: "step", step: name, ...extra });
  if (streaming) {
    res.status(200).set({ "Content-Type": `${NDJSON}; charset=utf-8`, "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
    res.flushHeaders();
  }

  try {
    const result = await importFile(req, { step, importId, signal: controller.signal, isGone: () => gone });
    if (!result) {
      console.info("Import cancelled: the page was closed before it finished (nothing saved)");
      return;
    }
    if (streaming) {
      send({ type: "done", status: 201, body: result });
      res.end();
    } else {
      res.status(201).json(result);
    }
  } catch (error) {
    // A short line for us: the file type and size and what went wrong. Never the file name or
    // any of the resume's text (the file name often holds the person's name).
    const kb = Math.round(req.file.buffer.length / 1024);
    const status = error.status ?? 500;
    console.error(`Import failed (${req.file.mimetype}, ${kb} KB): ${status} ${error.name}: ${error.message}`);
    if (!streaming) throw error;
    // The headers are sent already, so the error handler can't answer: the stream says it,
    // the way the error handler would
    if (status >= 500) console.error(error);
    const message = status >= 500 && process.env.NODE_ENV === "production" ? "Something went wrong on our side. Please try again." : error.message;
    send({ type: "error", status, message });
    res.end();
  } finally {
    running.delete(importId);
  }
};

// POST /api/resumes/import/:importId/quick (protected): "Use quick import instead". Stops the AI
// step of the user's import in progress; that import then finishes with the rule-based parser.
// 404 when there's no such import (any more): it has finished, or belongs to someone else.
export const quickImport = (req, res) => {
  const entry = running.get(req.params.importId);
  if (!entry || entry.userId !== String(req.user._id)) {
    res.status(404);
    throw new Error("This import has already finished.");
  }
  entry.controller.abort();
  res.json({ skipped: true });
};

// Returns the response body, or null when the browser went away (then nothing is saved)
const importFile = async (req, { step, importId, signal, isGone }) => {
  // 1. File -> plain text (throws 415/422 with a clear message if it can't), in the order
  //    it appears on the page, so titles stay above their bullet points
  const useAI = isAIEnabled();
  step("extracting", { ai: useAI });
  const text = await extractText(req.file, { readingOrder: true });

  // 2. Text -> resume data: the AI providers if configured, otherwise (or if they all fail, take
  //    longer than AI_IMPORT_TIMEOUT_MS, or the user skips them) the rule-based parser.
  //    parseWithAI throws a 422 if the resume is too long to parse completely.
  //    aiNotice names the provider and model (or why the rules were used), for the user.
  let parsed = null;
  let parsedWith = "rules";
  let aiNotice = rulesNotice("import");
  let aiStatus = aiNotice ? "failed" : "off"; // A notice without AI: configured, but not available
  if (useAI) {
    step("ai", { importId });
    const ai = await parseWithAI(text, { signal });
    ({ parsed, notice: aiNotice } = ai);
    if (parsed) parsedWith = "ai";
    aiStatus = parsed ? "used" : ai.failures.some((failure) => failure.reason === "cancelled") ? "skipped" : "failed";
  }
  if (isGone()) return null;
  if (!parsed) step("rules");
  parsed ??= parseWithRules(text);
  // The rule-based parser couldn't tell which bullet points belong to which job
  // (they're all under the first job), so the editor asks the user to check them
  const warnings = parsed.notes?.experienceBulletsUnassigned ? ["experience-bullets-unassigned"] : [];

  const data = sanitizeResume(parsed);

  // 3. The file's design (fonts, colours, columns, sections...), which the client matches to a
  //    template. null when it can't be read; the import still works.
  step("saving");
  const design = await detectDesign(req.file);
  if (isGone()) return null;

  // 4. Save it as a new resume for this user, with the uploaded file kept unchanged. No template
  //    yet: the user first sees their original, then keeps it or picks a (matching) template.
  const resume = await Resume.create({
    ...data,
    title: titleFromFileName(req.file.originalname),
    template: null,
    userId: req.user._id,
    original: { fileName: req.file.originalname.slice(0, 200), kind: kindOf(req.file.mimetype), size: req.file.buffer.length, uploadedAt: new Date(), design },
  });
  try {
    await saveOriginal(req.user._id, resume._id, req.file);
  } catch (error) {
    await Resume.deleteOne({ _id: resume._id }); // No resume pointing at a file that wasn't saved
    throw error;
  }

  return { resume, parsedWith, aiNotice, aiStatus, warnings };
};
