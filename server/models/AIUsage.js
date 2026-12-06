import mongoose from "mongoose";

// How many AI requests one user (or one logged-out visitor) made on one day (UTC), for
// AI_DAILY_LIMIT_PER_USER (services/ai/usage.js). MongoDB removes each day's count after
// expiresAt (two days later), so the collection stays small.
const aiUsageSchema = new mongoose.Schema(
  {
    who: { type: String, required: true }, // "user:<id>", or "visitor:<sha256 of the IP>" (never the IP itself)
    day: { type: String, required: true }, // "2026-12-06" (UTC)
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false }
);
aiUsageSchema.index({ who: 1, day: 1 }, { unique: true });
aiUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AIUsage = mongoose.model("AIUsage", aiUsageSchema);

export default AIUsage;
