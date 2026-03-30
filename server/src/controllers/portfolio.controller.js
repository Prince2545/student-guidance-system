import { listPortfolioByUserId } from "../repositories/portfolio.repo.js";
import { badRequest } from "../models/schemas.js";

export function getPortfolio(req, res, next) {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw badRequest("Unauthorized");
    res.json({ data: listPortfolioByUserId(userId), meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

