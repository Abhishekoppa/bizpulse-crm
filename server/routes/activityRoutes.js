import { Router } from "express";
import { listActivities } from "../controllers/activityController.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);
router.get("/", listActivities);

export default router;
