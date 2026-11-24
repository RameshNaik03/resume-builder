import express from "express";
import { analyzeResume, optimizeResume, rescoreResume, reviewOptimization } from "../controllers/atsController.js";
import { optionalAuth, protect } from "../middleware/auth.js";
import { atsLimiter, optimizeLimiter, rescoreLimiter } from "../middleware/rateLimiter.js";
import { uploadResumeFile } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { analyzeBody, optimizeBody, reviewBody } from "../validation/schemas.js";

const router = express.Router();

// Open to everyone. optionalAuth first so the limiter can count logged-in users per account,
// and the limiter before the upload so rejected requests don't even upload the file. The body
// (multipart) is only there after the upload, so it's checked last.
router.post("/analyze", optionalAuth, atsLimiter, uploadResumeFile, validate(analyzeBody), analyzeResume);

// Logged-in users only: these save to the user's own resumes (JSON body)
router.post("/optimize", protect, validate(optimizeBody), optimizeLimiter, optimizeResume);
router.patch("/review/:resumeId", protect, validate(reviewBody), reviewOptimization); // Accept / reject changes, ticked skills
router.post("/rescore/:resumeId", protect, rescoreLimiter, rescoreResume); // Review "Re-score", dashboard "Re-check"

export default router;
