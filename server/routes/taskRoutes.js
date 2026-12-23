import { Router } from "express";
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  taskCreateSchema,
  taskUpdateSchema,
  updateTask,
} from "../controllers/taskController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listTasks);
router.get("/:id", validateObjectId("id"), getTask);
router.post("/", validateBody(taskCreateSchema), createTask);
router.put("/:id", validateObjectId("id"), validateBody(taskUpdateSchema), updateTask);
router.delete("/:id", validateObjectId("id"), requireRole("Admin", "Manager"), deleteTask);

export default router;
