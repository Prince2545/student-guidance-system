import { Router } from "express";
import { getRoadmap } from "../controllers/roadmap.controller.js";

const router = Router();
router.get("/roadmap", getRoadmap);

export default router;
