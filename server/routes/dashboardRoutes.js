import { Router } from "express";
import { getMetrics } from "../controllers/dashboardController.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);
router.get("/metrics", getMetrics);

export default router;
