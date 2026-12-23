import { Router } from "express";
import {
  listNotifications,
  markAllRead,
  markNotificationRead,
} from "../controllers/notificationController.js";
import { authenticate } from "../middleware/auth.js";
import { validateObjectId } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);

router.get("/", listNotifications);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", validateObjectId("id"), markNotificationRead);

export default router;
