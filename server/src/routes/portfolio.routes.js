import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { getPortfolio } from "../controllers/portfolio.controller.js";

const router = Router();
router.use(requireAuth);

router.get("/portfolio", getPortfolio);

export default router;

