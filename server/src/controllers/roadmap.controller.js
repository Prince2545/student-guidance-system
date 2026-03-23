import { badRequest } from "../models/schemas.js";
import { getUserById } from "../repositories/user.repo.js";
import { buildRoadmap } from "../services/roadmap.service.js";

export function getRoadmap(req, res, next) {
  try {
    const userId = req.query.userId;
    if (!userId) throw badRequest("query param userId required");
    const user = getUserById(userId);
    if (!user) throw badRequest("user not found");
    res.json({ data: buildRoadmap(user), meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}
