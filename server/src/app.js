import express from "express";
import cors from "cors";
import path from "node:path";
import planRoutes from "./routes/plan.routes.js";
import roadmapRoutes from "./routes/roadmap.routes.js";
import progressRoutes from "./routes/progress.routes.js";
import authRoutes from "./routes/auth.routes.js";
import projectWorkRoutes from "./routes/project-work.routes.js";
import taskWorkRoutes from "./routes/task-work.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import careerTestRoutes from "./routes/career-test.routes.js";
import portfolioRoutes from "./routes/portfolio.routes.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  app.get("/health", (req, res) => {
    res.json({
      data: { ok: true, service: "student-guidance-api" },
      meta: { ts: new Date().toISOString(), version: "v1" }
    });
  });

  app.use(planRoutes);
  app.use(roadmapRoutes);
  app.use(progressRoutes);
  app.use(authRoutes);
  app.use(projectWorkRoutes);
  app.use(taskWorkRoutes);
  app.use(aiRoutes);
  app.use(careerTestRoutes);
  app.use(portfolioRoutes);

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
