import express from "express";
import {
  chooseOpening,
  createCoverLetter,
  deleteCoverLetter,
  generateCoverLetter,
  getCoverLetter,
  listCoverLetters,
  regenerateCoverLetter,
  updateCoverLetter,
} from "../controllers/coverLetterController.js";
import { protect } from "../middleware/auth.js";
import { coverLetterLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.js";
import { chooseOpeningBody, createLetterBody, generateLetterBody, regenerateLetterBody, updateLetterBody } from "../validation/schemas.js";

const router = express.Router();

// Logged-in users only; every letter, resume and job must be the user's own
router.use(protect);

router.post("/generate", validate(generateLetterBody), coverLetterLimiter, generateCoverLetter); // Write one for a job
router.post("/:id/regenerate", validate(regenerateLetterBody), coverLetterLimiter, regenerateCoverLetter); // Rewrite its body
router.post("/:id/opening", validate(chooseOpeningBody), chooseOpening); // Use another of its openings
router.route("/").get(listCoverLetters).post(validate(createLetterBody), createCoverLetter);
router.route("/:id").get(getCoverLetter).put(validate(updateLetterBody), updateCoverLetter).delete(deleteCoverLetter);

export default router;
