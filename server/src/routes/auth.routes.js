import { Router } from "express";
import {
  changePassword,
  changeSecurityQuestion,
  confirmResetPassword,
  login,
  me,
  requestResetQuestion,
  signup,
  updateProfile
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();
router.post("/auth/signup", signup);
router.post("/auth/login", login);
router.get("/auth/me", requireAuth, me);

router.patch("/auth/profile", requireAuth, updateProfile);
router.post("/auth/password/change", requireAuth, changePassword);
router.post("/auth/security/change", requireAuth, changeSecurityQuestion);

router.post("/auth/reset/question", requestResetQuestion);
router.post("/auth/reset/confirm", confirmResetPassword);

export default router;
