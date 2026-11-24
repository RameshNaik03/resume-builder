import express from "express";
import {
  changePassword,
  confirmEmailChange,
  deleteAccount,
  exportData,
  logoutAll,
  requestEmailChange,
  updatePreferences,
  updateProfile,
} from "../controllers/accountController.js";
import { protect } from "../middleware/auth.js";
import { accountLimiter, exportLimiter, sensitiveLimiter } from "../middleware/rateLimiter.js";
import { uploadAvatarFile } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { changePasswordBody, confirmEmailBody, deleteAccountBody, emailChangeBody, preferencesBody, profileBody } from "../validation/schemas.js";

const router = express.Router();

// Every account route needs a login (and the limiters count per user, so protect comes first)
router.use(protect);

// The profile may be multipart, so its body is only there after the upload
router.patch("/profile", accountLimiter, uploadAvatarFile, validate(profileBody), updateProfile);
router.patch("/preferences", validate(preferencesBody), accountLimiter, updatePreferences);

// Sensitive: these need the current password (or an emailed token) and are limited harder.
// A body of the wrong shape is refused before the limiter (it never checks a password).
router.post("/email", validate(emailChangeBody), sensitiveLimiter, requestEmailChange);
router.post("/email/confirm", validate(confirmEmailBody), sensitiveLimiter, confirmEmailChange);
router.post("/password", validate(changePasswordBody), sensitiveLimiter, changePassword);
router.post("/logout-all", sensitiveLimiter, logoutAll);
router.delete("/", validate(deleteAccountBody), sensitiveLimiter, deleteAccount);

router.get("/export", exportLimiter, exportData);

export default router;
