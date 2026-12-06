import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "node:crypto";
import AIUsage from "../../models/AIUsage.js";
import { dailyAILimit } from "./config.js";

// AI_DAILY_LIMIT_PER_USER: the most AI requests one user may make per day (UTC), so one visitor
// can't use up a shared limit (e.g. Ollama Cloud's). Counted per logged-in user, or per visitor
// (by a hash of their IP address) where AI works without logging in (the ATS checker).
//
// The features don't pass the user down to the AI layer: aiRequestContext (a middleware in
// app.js) remembers the request, and the layer asks whoIsAsking(). Outside a request (scripts,
// unit tests) nobody is asking, so there's no limit.

const storage = new AsyncLocalStorage();
const DAY_MS = 24 * 60 * 60 * 1000;

// Express middleware: everything this request does (also after an await) can find it
export const aiRequestContext = (req, res, next) => storage.run({ req }, next);

// Who the current request is for: "user:<id>", "visitor:<hash>", or null outside a request.
// req.user is read now, not when the request arrived: the protect middleware sets it later.
export function whoIsAsking() {
  const req = storage.getStore()?.req;
  if (!req) return null;
  if (req.user?._id) return `user:${req.user._id}`;
  const ip = req.ip || req.socket?.remoteAddress;
  return ip ? `visitor:${crypto.createHash("sha256").update(String(ip)).digest("hex").slice(0, 32)}` : null;
}

const today = (now = new Date()) => now.toISOString().slice(0, 10);

let indexesReady = null;

// Counts one AI request for whoever is asking, if they're under today's limit.
// Returns { allowed: true } or { allowed: false, limit }. Always allowed without a limit, or
// outside a request.
export async function takeAIRequest() {
  const limit = dailyAILimit();
  const who = whoIsAsking();
  if (!limit || !who) return { allowed: true };

  const now = new Date();
  try {
    // The unique index must exist before counting, or two first requests could both insert
    indexesReady ??= AIUsage.init().catch((error) => {
      indexesReady = null; // Try again next time
      throw error;
    });
    await indexesReady;
    // Only matches while under the limit; at the limit the upsert tries to insert a second
    // document for the same day, which the unique index refuses (E11000): over the limit
    await AIUsage.findOneAndUpdate(
      { who, day: today(now), count: { $lt: limit } },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + 2 * DAY_MS) } },
      { upsert: true }
    );
    return { allowed: true };
  } catch (error) {
    if (error.code === 11000) return { allowed: false, limit };
    // Counting failed (e.g. the database): let it through rather than fail the feature
    console.error(`[ai] couldn't count today's AI requests (${error.name}), so this one isn't limited`);
    return { allowed: true };
  }
}

// Forgets that the indexes were created (tests drop the database between suites)
export function resetAIUsage() {
  indexesReady = null;
}
