import express from "express";
import { register, login, getMe, forgotPassword, resetPassword } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.js";
import { forgotPasswordBody, loginBody, registerBody, resetPasswordBody } from "../validation/schemas.js";

const router = express.Router();

// Rate limited: these are the routes attackers would hammer. A body of the wrong shape is
// refused first (it does no work, so it doesn't count; every real attempt still does).
router.post("/register", validate(registerBody), authLimiter, register);
router.post("/login", validate(loginBody), authLimiter, login);
router.post("/forgot-password", validate(forgotPasswordBody), authLimiter, forgotPassword);
router.post("/reset-password/:token", validate(resetPasswordBody), authLimiter, resetPassword);

// Not rate limited: the app calls this on every page load
router.get("/me", protect, getMe);

export default router;
