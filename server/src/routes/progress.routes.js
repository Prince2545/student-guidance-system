import { Router } from "express";
import { getProgress, updateProgress } from "../controllers/progress.controller.js";

const router = Router();
router.post("/progress/update", updateProgress);
router.get("/progress", getProgress);

export default router;
