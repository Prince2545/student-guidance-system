import jwt from "jsonwebtoken";
import { config } from "../config.js";

export function requireAuth(req, res, next) {
  try {
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) {
      const e = new Error("Unauthorized");
      e.status = 401;
      throw e;
    }
    const payload = jwt.verify(token, config.jwtSecret);
    req.auth = payload;
    next();
  } catch {
    res.status(401).json({
      error: { message: "Unauthorized", status: 401 },
      meta: { ts: new Date().toISOString(), version: "v1" }
    });
  }
}
