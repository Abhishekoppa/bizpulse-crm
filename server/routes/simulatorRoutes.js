import { Router } from "express";
import {
  resetDemoData,
  simulateCustomer,
  simulateDeal,
  simulateLead,
  simulateNotification,
  simulateTask,
} from "../controllers/simulatorController.js";
import { authenticate, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(authenticate, requireRole("Admin"));

router.post("/lead", simulateLead);
router.post("/customer", simulateCustomer);
router.post("/deal", simulateDeal);
router.post("/task", simulateTask);
router.post("/notification", simulateNotification);
router.post("/reset", resetDemoData);

export default router;
