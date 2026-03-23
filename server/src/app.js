import express from "express";
import cors from "cors";
import planRoutes from "./routes/plan.routes.js";
import roadmapRoutes from "./routes/roadmap.routes.js";
import progressRoutes from "./routes/progress.routes.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (req, res) => {
    res.json({
      data: { ok: true, service: "student-guidance-api" },
      meta: { ts: new Date().toISOString(), version: "v1" }
    });
  });

  app.use(planRoutes);
  app.use(roadmapRoutes);
  app.use(progressRoutes);

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({
      error: { message: err.message || "Internal Server Error", status },
      meta: { ts: new Date().toISOString(), version: "v1" }
    });
  });

  return app;
}
