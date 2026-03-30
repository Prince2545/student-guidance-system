import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  addAttachment,
  createTask,
  listMyTasks,
  listProjectTasks,
  removeTask,
  uploadAttachment,
  updateTask
} from "../controllers/task-work.controller.js";

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(process.cwd(), "uploads")),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || "");
      const name = `att_${Date.now()}_${Math.random().toString(16).slice(2)}${ext}`;
      cb(null, name);
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});
router.get("/tasks", listMyTasks);
router.get("/projects/:projectId/tasks", listProjectTasks);
router.post("/projects/:projectId/tasks", createTask);
router.patch("/tasks/:taskId", updateTask);
router.delete("/tasks/:taskId", removeTask);
router.post("/tasks/:taskId/attachments", addAttachment);
router.post("/tasks/:taskId/attachments/upload", upload.single("file"), uploadAttachment);

export default router;
