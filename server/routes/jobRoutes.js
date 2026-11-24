import express from "express";
import { analyzeJobDescription, confirmSkill, declineSkill, deleteJob, getJob, listJobs, tailorOptions, tailorToJob } from "../controllers/jobController.js";
import { protect } from "../middleware/auth.js";
import { jobAnalyzeLimiter, tailorLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.js";
import { analyzeJobBody, confirmSkillBody, declineSkillBody, tailorBody, tailorOptionsBody } from "../validation/schemas.js";

const router = express.Router();

// Logged-in users only (JSON bodies)
router.post("/analyze", protect, validate(analyzeJobBody), jobAnalyzeLimiter, analyzeJobDescription); // Read a job description
router.post("/options", protect, validate(tailorOptionsBody), tailorOptions); // What the options panel offers for a resume and job
router.post("/tailor", protect, validate(tailorBody), tailorLimiter, tailorToJob); // A new resume tailored to the job
router.post("/confirm-skill", protect, validate(confirmSkillBody), confirmSkill); // Add a missing skill the user says they have
router.get("/", protect, listJobs); // Past tailored jobs
router.get("/:id", protect, getJob); // One job with its match report
router.delete("/:id", protect, deleteJob); // The whole application: job, tailored resume, cover letters
router.post("/:id/decline-skill", protect, validate(declineSkillBody), declineSkill); // "I don't have this"

export default router;
